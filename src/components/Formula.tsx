import katex from 'katex'
import 'katex/dist/katex.min.css'

export function Formula({ children, block = true }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { displayMode: block, throwOnError: false, strict: false })
  return <div className={block ? 'formula formula-block' : 'formula'} dangerouslySetInnerHTML={{ __html: html }} />
}
