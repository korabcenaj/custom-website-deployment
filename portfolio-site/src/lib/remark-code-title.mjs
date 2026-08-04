/**
 * remark-code-title — Custom remark plugin that extracts a `title` meta
 * attribute from fenced code blocks and renders it as a header above the block.
 *
 * Usage in markdown:  ```js title="server.py"
 */
import { visit } from 'unist-util-visit';

export function remarkCodeTitle() {
  return (tree) => {
    visit(tree, 'code', (node, index, parent) => {
      if (!node.meta) return;
      const match = node.meta.match(/title="([^"]+)"/);
      if (!match) return;

      const title = match[1];

      const titleNode = {
        type: 'html',
        value: `<div class="code-block-title">${title}</div>`,
      };

      const wrapperStart = {
        type: 'html',
        value: '<div class="code-block-wrapper">',
      };
      const wrapperEnd = {
        type: 'html',
        value: '</div>',
      };

      parent.children.splice(index, 0, wrapperStart, titleNode);
      const codeIndex = index + 2;
      parent.children.splice(codeIndex + 1, 0, wrapperEnd);
    });
  };
}
