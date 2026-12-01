import {DIAGNOSIS_CLASS_NAME_ZH_CN} from '../constants/diagnosis';

describe('canonical public weight labels', () => {
  test.each([
    ['Corn_(maize)___Common_rust_', '玉米普通锈病'],
    ['Corn_(maize)___Northern_Leaf_Blight', '玉米大斑病'],
    ['Cherry_(including_sour)___Powdery_mildew', '樱桃白粉病'],
    ['Pepper,_bell___Bacterial_spot', '甜椒细菌性叶斑病'],
    ['Grape___Esca_(Black_Measles)', '葡萄埃斯卡病'],
  ])('%s has a Chinese display label', (label, expected) => {
    expect(DIAGNOSIS_CLASS_NAME_ZH_CN[label as keyof typeof DIAGNOSIS_CLASS_NAME_ZH_CN]).toBe(expected);
  });
});
