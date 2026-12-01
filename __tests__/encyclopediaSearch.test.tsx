import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {TextInput, ScrollView, Text} from 'react-native';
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
jest.mock('../components/ui/icon', () => ({ChevronDownIcon: () => null}));
jest.mock('../components/ui/toast', () => ({useToast: () => ({show: mockToastShow}), Toast: () => null, ToastTitle: () => null}));
jest.mock('../components/layout/MainLayout', () => ({children}: any) => children);
jest.mock('../components/card/KnowledgeCard', () => jest.fn(() => null));
jest.mock('../api/modules/Knowledge/crop', () => ({getCrops: jest.fn(async () => ({data: []}))}));
jest.mock('../api/modules/Knowledge/knowledge', () => ({getKnowledgeList: jest.fn(async () => ({data: {list: []}}))}));
import EncyclopediaScreen from '../screens/encyclopedia';
import {getKnowledgeList} from '../api/modules/Knowledge/knowledge';

test('encyclopedia keeps the same native input while typing, submits the full query and clears the applied filter', async () => {
  let tree: renderer.ReactTestRenderer;
  await act(async () => {tree=renderer.create(<EncyclopediaScreen navigation={{navigate: jest.fn()} as any} route={{} as any}/>);});
  const original=tree!.root.findByType(TextInput);
  for (const value of ['a', 'ab', 'abc']) {
    await act(async () => {tree!.root.findByType(TextInput).props.onChangeText(value);});
    expect(tree!.root.findByType(TextInput)).toBe(original);
    expect(original.props.value).toBe(value);
  }
  await act(async () => {original.props.onSubmitEditing({nativeEvent: {text: 'abc'}});});
  expect(getKnowledgeList).toHaveBeenLastCalledWith(expect.objectContaining({keyword: 'abc'}), expect.objectContaining({signal: expect.anything()}));
  await act(async () => {tree!.root.findByProps({accessibilityLabel: '清除搜索'}).props.onPress();});
  expect(original.props.value).toBe('');
  expect(tree!.root.findAllByProps({accessibilityLabel: '清除搜索'})).toHaveLength(0);
  expect(getKnowledgeList).toHaveBeenLastCalledWith(expect.objectContaining({keyword: ''}), expect.objectContaining({signal: expect.anything()}));
  act(()=>tree!.unmount());
});

import KnowledgeCard from '../components/card/KnowledgeCard';
function deferred() {
 let resolve:(value:any)=>void;let reject:(error:Error)=>void;
 const promise=new Promise<any>((res,rej)=>{resolve=res;reject=rej;});
 return {promise,resolve:resolve!,reject:reject!};
}
const result=(rows:any[])=>({data:{list:rows}} as any);
const rows=(start:number)=>Array.from({length:12},(_,index)=>({id:start+index,name:'row-'+(start+index)}));
async function mount() {
 let tree:renderer.ReactTestRenderer;
 await act(async()=>{tree=renderer.create(<EncyclopediaScreen navigation={{navigate:jest.fn()} as any} route={{} as any}/>);});
 return tree!;
}
async function search(tree:renderer.ReactTestRenderer,value:string) {
 await act(async()=>{tree.root.findByType(TextInput).props.onChangeText(value);});
 await act(async()=>{tree.root.findByType(TextInput).props.onSubmitEditing({nativeEvent:{text:value}});});
}
function visibleText(tree:renderer.ReactTestRenderer) {
 return tree.root.findAllByType(Text).flatMap(node=>[node.props.children].flat(Infinity))
  .filter(value=>typeof value==='string' || typeof value==='number').join(' ');
}
function reachBottom(tree:renderer.ReactTestRenderer) {
 tree.root.findByType(ScrollView).props.onScroll({nativeEvent:{layoutMeasurement:{height:100},contentOffset:{y:100},contentSize:{height:200}}});
}
beforeEach(()=>{jest.mocked(getKnowledgeList).mockReset().mockResolvedValue(result([]));mockToastShow.mockClear();});
it('keeps the new query result when the obsolete query completes last',async()=>{
 const tree=await mount();const old=deferred();const recent=deferred();
 jest.mocked(getKnowledgeList).mockReturnValueOnce(old.promise).mockReturnValueOnce(recent.promise);
 await search(tree,'old');await search(tree,'new');
 await act(async()=>{recent.resolve(result([{id:2,name:'new disease'}]));});
 await act(async()=>{old.resolve(result([{id:1,name:'old disease'}]));});
 expect(tree.root.findAllByType(KnowledgeCard).map(node=>node.props.knowledge.title)).toEqual(['new disease']);
 act(()=>tree.unmount());
});
it('coalesces repeated bottom events and advances to page 3 after page 2 resolves',async()=>{
 jest.mocked(getKnowledgeList).mockResolvedValueOnce(result(rows(1)));
 const tree=await mount();const second=deferred();
 jest.mocked(getKnowledgeList).mockReturnValueOnce(second.promise);
 await act(async()=>{reachBottom(tree);reachBottom(tree);});
 expect(getKnowledgeList).toHaveBeenCalledTimes(2);
 await act(async()=>{second.resolve(result(rows(13)));});
 await act(async()=>{reachBottom(tree);});
 expect(jest.mocked(getKnowledgeList).mock.calls[2][0].page).toBe(3);
 expect(tree.root.findAllByType(KnowledgeCard)).toHaveLength(24);
 act(()=>tree.unmount());
});
it('does not show refresh success after an API failure',async()=>{
 const tree=await mount();jest.mocked(getKnowledgeList).mockRejectedValueOnce(new Error('fixture network failure'));
 await act(async()=>{await tree.root.findByType(ScrollView).props.refreshControl.props.onRefresh();});
 expect(mockToastShow).toHaveBeenCalledTimes(1);
 expect(visibleText(tree)).toContain('获取病害知识失败');
 expect(visibleText(tree)).not.toContain('未找到匹配的病害');
 jest.mocked(getKnowledgeList).mockResolvedValueOnce(result([{id:7,name:'recovered disease'}]));
 await act(async()=>{tree.root.findByProps({accessibilityLabel:'重新加载病害列表'}).props.onPress();});
 expect(tree.root.findAllByType(KnowledgeCard).map(node=>node.props.knowledge.title)).toEqual(['recovered disease']);
 expect(visibleText(tree)).not.toContain('获取病害知识失败');
 act(()=>tree.unmount());
});
it('aborts and ignores late failure after leaving the screen',async()=>{
 const pending=deferred();jest.mocked(getKnowledgeList).mockReturnValueOnce(pending.promise);
 const tree=await mount();const config=jest.mocked(getKnowledgeList).mock.calls[0][1] as any;
 act(()=>tree.unmount());
 await act(async()=>{pending.reject(new Error('late network failure'));});
 expect(mockToastShow).not.toHaveBeenCalled();
 expect(config?.signal.aborted).toBe(true);
});
