<div align="center">
  <a href="https://github.com/gvastethecreator/vscode-quote-switcher"><img src="media/icon.png" alt="Quote Switcher" width="256" /></a>

# Quote Switcher

**Change quote style without changing the represented string value.**

[Try the interactive demo](https://quote-switcher.gvaste.dev/)

<p align="center">
  <a href="https://github.com/gvastethecreator/vscode-quote-switcher/releases"><img alt="Release" src="https://shieldcn.dev/github/gvastethecreator/vscode-quote-switcher/release.png?size=xs&color=111111" /></a>
  <a href="https://marketplace.visualstudio.com/items?itemName=gvastethecreator.quote-switcher"><img alt="VS Code Marketplace" src="https://shieldcn.dev/badge/vscode-marketplace-abcde3.png?size=xs&logo=ri%3ATbBrandVscode&color=111111" /></a>
  <a href="LICENSE"><img alt="MIT license" src="https://shieldcn.dev/github/license/gvastethecreator/vscode-quote-switcher.png?variant=secondary&color=111111&size=xs" /></a>
  <a href="https://github.com/gvastethecreator/vscode-quote-switcher"><img alt="GitHub" src="https://shieldcn.dev/badge/github-111.png?size=xs&logo=github" /></a>
  <a href="https://github.com/gvastethecreator/vscode-quote-switcher/actions/workflows/ci.yml"><img alt="CI status" src="https://shieldcn.dev/github/ci/gvastethecreator/vscode-quote-switcher.png?workflow=ci.yml&branch=main&variant=secondary&color=111111&size=xs" /></a>
</p>
</div>

<img src="media/preview.png" alt="Quote Switcher before and after converting three TypeScript strings" width="100%" />

## Highlights

- Cycle single, double, and template quotes in JavaScript and TypeScript.
- Convert JSON and JSONC strings safely to double quotes.
- Handle multiple cursors in one edit and one undo step.
- Preserve the decoded string value or leave the source unchanged.

## Use

If several selections fail, choose **Show Issues** on the warning. Pick a reason to jump to that location. The whole edit stays unchanged.

Place cursors inside string literals, then run **Quote Switcher: Cycle Quotes**. Direct conversion commands are also available from the Command Palette.

The extension ignores comments, regex literals, unsafe templates, malformed strings, and selections that cross literal boundaries. It has no telemetry, network access, filesystem access, or stored document content.

More details: [compatibility](docs/compatibility.md) · [security](SECURITY.md)

---

<p align="center">
  <a href="https://github.com/sponsors/gvastethecreator"><img src="https://shieldcn.dev/badge/support%20this-project.png?size=xs&amp;logo=ri%3APiHeartFill&amp;logoColor=b85a90&amp;brand=github&amp;mode=dark&color=111111"></a>
  <a href="https://github.com/gvastethecreator/vscode-quote-switcher/stargazers"><img alt="GitHub stars" src="https://shieldcn.dev/github/stars/gvastethecreator/vscode-quote-switcher.png?variant=secondary&color=111111&size=xs" /></a>
  <a href="https://github.com/gvastethecreator"><img src="https://shieldcn.dev/badge/follow%20me-/gvastethecreator.png?size=xs&amp;logo=github&amp;brand=github&amp;mode=dark&color=111111"></a>
  <a href="https://x.com/gvastebb"><img src="https://shieldcn.dev/x/follow/gvastebb.png?size=xs&color=111111&mode=dark"></a>
</p>
