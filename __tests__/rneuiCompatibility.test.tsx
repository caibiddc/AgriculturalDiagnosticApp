import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text, TextInput} from 'react-native';
import {ListItem, SearchBar, ThemeProvider} from '@rneui/themed';

test('coordinated UI packages render the ListItem API used by diagnosis and feedback history', () => {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree=renderer.create(
      <ThemeProvider>
        <ListItem><ListItem.Content>
          <ListItem.Title>番茄早疫病</ListItem.Title>
          <ListItem.Subtitle>已完成</ListItem.Subtitle>
        </ListItem.Content></ListItem>
      </ThemeProvider>,
    );
  });
  const labels=tree!.root.findAllByType(Text).map(node=>node.props.children);
  expect(labels).toContain('番茄早疫病');
  expect(labels).toContain('已完成');
  act(()=>tree!.unmount());
});

test('SearchBar preserves controlled search values and the text-change callback', () => {
  const change=jest.fn();
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree=renderer.create(<ThemeProvider><SearchBar value="番茄" placeholder="搜索病害" onChangeText={change}/></ThemeProvider>);
  });
  const input=tree!.root.findByType(TextInput);
  expect(input.props.value).toBe('番茄');
  expect(input.props.placeholder).toBe('搜索病害');
  act(()=>input.props.onChangeText('苹果'));
  expect(change).toHaveBeenCalledWith('苹果');
  act(()=>tree!.unmount());
});
