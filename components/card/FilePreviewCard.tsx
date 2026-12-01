import {logSafeError} from '@/utils/safeLog';
import {fileDownload} from '@/api/modules';
import type {DetectPrediction, DiagnoseResult} from '@/api/interface/diagnosis';
import React, {useEffect, useState} from 'react';
import {Image as NativeImage, StyleSheet, View} from 'react-native';
import Svg, {Rect} from 'react-native-svg';

export type FilePreviewCardProps = {
  fileId?: number;
  result?: DiagnoseResult | null;
  thumbnail?: boolean;
};

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      resolve(reader.result as string);
    };
    reader.readAsDataURL(blob);
  });

const FilePreviewCard: React.FC<FilePreviewCardProps> = ({
  fileId,
  result,
  thumbnail = false,
}) => {
  const [image, setImage] = useState<{fileId: number; uri: string}>();
  const [decoded, setDecoded] = useState<{
    uri: string;
    width: number;
    height: number;
  }>();
  const uri = image?.fileId === fileId ? image?.uri : undefined;

  useEffect(() => {
    if (!fileId) return;
    let active = true;
    fileDownload(fileId)
      .then(blobToBase64)
      .then(data => {
        if (active) setImage({fileId, uri: data});
      })
      .catch(error => {
        if (active) logSafeError('诊断图片加载失败', error);
      });
    return () => {
      active = false;
    };
  }, [fileId]);

  if (!uri) return null;
  const natural = decoded?.uri === uri ? decoded : undefined;
  const reported = result?.image_size;
  const size =
    reported && Number.isFinite(reported.width) && reported.width > 0 &&
    Number.isFinite(reported.height) && reported.height > 0
      ? reported : natural;
  const detections = result?.predictions?.filter(
    (prediction): prediction is DetectPrediction => {
      if (prediction.type !== 'detect' || !prediction.bbox) return false;
      const {x, y, width, height} = prediction.bbox;
      return [x, y, width, height].every(Number.isFinite) && width > 0 && height > 0;
    },
  ) ?? [];
  const annotated = size && natural && detections.length > 0;

  return (
    <View
      accessible
      accessibilityLabel={annotated ? `诊断标注图，${detections.length} 处标注` : '诊断图片'}
      className="rounded-lg bg-background-50 overflow-hidden"
      style={thumbnail ? {width: 84, height: 84} : {
        width: '100%',
        aspectRatio: natural ? natural.width / natural.height : 1,
      }}>
      <NativeImage
        source={{uri}}
        style={[StyleSheet.absoluteFill, {opacity: detections.length > 0 && !natural ? 0 : 1}]}
        resizeMode="contain"
        onLoad={({nativeEvent: {source}}) => {
          if (source.width > 0 && source.height > 0) {
            setDecoded({uri, width: source.width, height: source.height});
          }
        }}
      />
      {annotated && (
        <Svg
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          width="100%"
          height="100%"
          viewBox={`0 0 ${natural.width} ${natural.height}`}>
          {detections.map(({bbox}, index) => (
            <Rect
              key={index}
              x={bbox.x * natural.width / size.width}
              y={bbox.y * natural.height / size.height}
              width={bbox.width * natural.width / size.width}
              height={bbox.height * natural.height / size.height}
              fill="none"
              stroke="#ef4444"
              strokeWidth={Math.max(natural.width, natural.height) / (thumbnail ? 52 : 160)}
            />
          ))}
        </Svg>
      )}
    </View>
  );
};

export default FilePreviewCard;
