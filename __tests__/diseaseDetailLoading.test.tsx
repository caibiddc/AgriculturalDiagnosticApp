import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {TextInput, ScrollView} from 'react-native';
const mockToastShow=jest.fn();
jest.mock('../components/ui/box', () => {
  const {View: Wrap} = require('react-native');
  return {Box: Wrap};
});
jest.mock('../components/ui/grid', () => {
  const {View: Wrap} = require('react-native');
  return {Grid: Wrap, GridItem: Wrap};
});
jest.mock('../components/ui/heading', () => {
  const {View: Wrap} = require('react-native');
  return {Heading: Wrap};
});
jest.mock('../components/ui/hstack', () => {
  const {View: Wrap} = require('react-native');
  return {HStack: Wrap};
});
jest.mock('../components/ui/vstack', () => {
  const {View: Wrap} = require('react-native');
  return {VStack: Wrap};
});
jest.mock('../components/ui/select', () => {
  const {View: Wrap} = require('react-native');
  return {Select: Wrap, SelectBackdrop: Wrap, SelectContent: Wrap, SelectDragIndicator: Wrap, SelectDragIndicatorWrapper: Wrap, SelectIcon: Wrap, SelectInput: Wrap, SelectItem: Wrap, SelectPortal: Wrap, SelectTrigger: Wrap};
});
jest.mock('../components/ui/text', () => ({Text: require('react-native').Text}));
jest.mock('../components/ui/icon', () => ({ChevronDownIcon: () => null, Icon: require('react-native').View}));
jest.mock('../components/ui/toast', () => ({useToast: () => ({show: mockToastShow}), Toast: () => null, ToastTitle: () => null}));
jest.mock('../components/layout/MainLayout', () => ({children}: any) => children);
jest.mock('../components/card/KnowledgeCard', () => jest.fn(() => null));
jest.mock('../api/modules/Knowledge/crop', () => ({getCrops: jest.fn(async () => ({data: []}))}));
jest.mock('../api/modules/Knowledge/knowledge', () => ({getKnowledgeList: jest.fn(async () => ({data: {list: []}}))}));
jest.mock('../components/ui/image', () => ({Image: require('react-native').Image}));
jest.mock('../api/modules/Knowledge/disease', () => ({getDiseaseDetail: jest.fn()}));
import DiseaseDetail from '../screens/encyclopedia/disease-detail';
import {getDiseaseDetail} from '../api/modules/Knowledge/disease';
const navigation={goBack:jest.fn(),reset:jest.fn()};
const page=(id:number)=><DiseaseDetail route={{params:{diseaseId:id}} as any} navigation={navigation as any}/>;
it('shows an explicit failure and retries successfully rather than spinning indefinitely',async()=>{
 jest.mocked(getDiseaseDetail).mockRejectedValueOnce(new Error('fixture network failure')).mockResolvedValueOnce({data:{id:3,name:'fixture disease',symptoms:[],treatments:[],environmentFactors:[]}} as any);
 let tree:renderer.ReactTestRenderer;
 await act(async()=>{tree=renderer.create(page(3));});
 expect(JSON.stringify(tree!.toJSON())).toContain('获取病害详情失败');
 expect(JSON.stringify(tree!.toJSON())).not.toContain('加载中...');
 await act(async()=>{tree!.root.findByProps({accessibilityLabel:'重新加载病害详情'}).props.onPress();});
 expect(getDiseaseDetail).toHaveBeenCalledTimes(2);
 expect(JSON.stringify(tree!.toJSON())).toContain('fixture disease');
 act(()=>tree!.unmount());
});
it('ignores the old disease response after navigating to a different disease',async()=>{
 let resolve:(value:any)=>void;const old=new Promise<any>(r=>{resolve=r;});
 jest.mocked(getDiseaseDetail).mockReset().mockReturnValueOnce(old).mockResolvedValueOnce({data:{id:4,name:'current disease',symptoms:[],treatments:[],environmentFactors:[]}} as any);
 let tree:renderer.ReactTestRenderer;
 await act(async()=>{tree=renderer.create(page(3));});
 await act(async()=>{tree!.update(page(4));});
 await act(async()=>{resolve!({data:{id:3,name:'obsolete disease',symptoms:[],treatments:[],environmentFactors:[]}});});
 expect(JSON.stringify(tree!.toJSON())).toContain('current disease');
 expect(JSON.stringify(tree!.toJSON())).not.toContain('obsolete disease');
 act(()=>tree!.unmount());
});
