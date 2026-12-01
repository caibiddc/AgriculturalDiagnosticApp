import {AxiosError} from 'axios';
import type {CustomInternalAxiosRequestConfig} from '../api/interface';
import NetInfo from '@react-native-community/netinfo';
import RequestHttp from '../api';
import {uploadDiseaseImage} from '../api/modules/diagnosis';

describe('mobile network and upload behavior', () => {
  const toast = {show: jest.fn()} as any;
  beforeEach(() => {
    RequestHttp.instance = undefined as any;
    toast.show.mockClear();
  });
  it('keeps the original network error if the connectivity probe itself fails', async () => {
    const http = RequestHttp.initialize(toast);
    let original: AxiosError;
    http.service.defaults.adapter = async config => {
      original = new AxiosError('Network Error', 'ERR_NETWORK', config);
      throw original;
    };
    (NetInfo.fetch as jest.Mock).mockRejectedValueOnce(new Error('Native network probe failed'));
    try {await http.get('/diagnosis/history'); throw new Error('Request unexpectedly succeeded');}
    catch (error) {expect(error).toBe(original!);}
  });
  it('does not send requests already cancelled by the caller', async () => {
    const http = RequestHttp.initialize(toast);
    const adapter = jest.fn();
    http.service.defaults.adapter = adapter;
    const controller = new AbortController();
    controller.abort();
    await expect(http.get('/diagnosis/history', undefined, {signal:controller.signal})).rejects.toMatchObject({code:'ERR_CANCELED'});
    expect(adapter).not.toHaveBeenCalled();
    expect(toast.show).not.toHaveBeenCalled();
  });
  it('retains multipart uploads and lets independent uploads complete', async () => {
    const http = RequestHttp.initialize(toast);
    http.service.defaults.adapter = async config => {
      expect((config as CustomInternalAxiosRequestConfig).cancel).toBe(false);
      expect(config.data).toBeInstanceOf(FormData);
      expect(config.signal?.aborted).not.toBe(true);
      return {status:201,statusText:'Created',headers:{},config,data:{code:201,data:{id:1}}};
    };
    const image = {uri:'file:///test/leaf.jpg',type:'image/jpeg',name:'leaf.jpg'} as any;
    const results = await Promise.all([uploadDiseaseImage(image),uploadDiseaseImage(image)]);
    expect(results).toHaveLength(2);
  });
});
