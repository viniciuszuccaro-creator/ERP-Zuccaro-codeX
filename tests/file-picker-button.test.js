import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

test('file picker uses a native button contract with its own input and preserves disabled state', () => {
 const file = 'src/components/ui/file-picker-button.jsx';
 const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
 const source = ast.statements.filter(node => !ts.isImportDeclaration(node)).map(node => node.getFullText(ast)).join('\n');
 const compiled = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText;
 const exports = {};
 const react = {createElement: (type, props, ...children) => ({type,props,children})};
 const refs = [];
 const useId = () => `input-${refs.length}`;
 function useRef(current) {
  const ref = { current };
  refs.push(ref);
  return ref;
 }
 const button = 'Button';
 new Function('exports','React','Button','useRef','useId',compiled)(exports,react,button,useRef,useId);
 const selected = () => {};
 const first = exports.FilePickerButton({accept:'.xml',disabled:true,onChange:selected});
 const second = exports.FilePickerButton({accept:'.dwg',disabled:false,onChange:selected});
 const [input, trigger] = first.children;
 assert.equal(input.props.type,'file');
 assert.equal(input.props.accept,'.xml');
 assert.equal(input.props.onChange,selected);
 assert.equal(trigger.type,button);
 assert.equal(trigger.props.type,'button');
 assert.equal(trigger.props['aria-controls'],input.props.id);
 assert.notEqual(input.props.id,second.children[0].props.id);
 assert.equal(trigger.props.disabled,true);
 assert.equal(input.props.disabled,true);
 assert.notEqual(input.props.ref,second.children[0].props.ref);
 let clicks = 0;
 refs[1].current = {click: () => { clicks += 1; }};
 second.children[1].props.onClick();
 assert.equal(clicks,1);
});
