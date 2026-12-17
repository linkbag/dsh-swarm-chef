import { Fragment, memo, type ReactNode } from 'react'
import { Lexer, type Token, type Tokens } from 'marked'
import { useT } from './locale'

// Agent output is data. Only construct trusted React elements, never HTML,
// links, images, raw attributes, or interactive controls from the model.
function format(tokens: Token[], depth = 0): ReactNode {
  if (depth > 20) return tokens.map(token => token.raw).join('')
  const nested = (items: Token[] = []) => format(items, depth + 1)
  const cell = (item: Tokens.TableCell) => nested(item.tokens)
  return tokens.map((token, i) => {
    switch (token.type) {
      case 'space': return null
      case 'hr': return <hr key={i} />
      case 'br': return <br key={i} />
      case 'heading': return <h5 key={i} data-depth={token.depth}>{nested(token.tokens)}</h5>
      case 'paragraph': return <p key={i}>{nested(token.tokens)}</p>
      case 'blockquote': return <blockquote key={i}>{nested(token.tokens)}</blockquote>
      case 'codespan': return <code key={i}>{token.text}</code>
      case 'code': return <pre key={i}><code>{token.text}</code></pre>
      case 'em': return <em key={i}>{nested(token.tokens)}</em>
      case 'strong': return <strong key={i}>{nested(token.tokens)}</strong>
      case 'del': return <del key={i}>{nested(token.tokens)}</del>
      case 'escape': return token.text
      case 'checkbox': return token.checked ? '☑ ' : '☐ '
      case 'text': return token.tokens ? <Fragment key={i}>{nested(token.tokens)}</Fragment> : token.text
      case 'list': {
        const content = token.items.map((item: Tokens.ListItem, j: number) => <li key={j}>{nested(item.tokens)}</li>)
        return token.ordered ? <ol key={i} start={token.start || 1}>{content}</ol> : <ul key={i}>{content}</ul>
      }
      case 'table': return <div className="dsh-chef-table" key={i}>
        <table>
          <thead><tr>{token.header.map((c: Tokens.TableCell, j: number) => <th key={j} scope="col">{cell(c)}</th>)}</tr></thead>
          <tbody>{token.rows.map((row: Tokens.TableCell[], r: number) =>
            <tr key={r}>{row.map((c, j) => <td key={j}>{cell(c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      // Preserve source for references, raw HTML and unknown extensions.
      default: return token.raw
    }
  })
}

export const ReportText = memo(function ReportText({ text }: { text: string }): JSX.Element {
  const t = useT()
  const shortened = (text.length === 2001 || text.length === 32769) && text.endsWith('…')
  let content: ReactNode
  try {
    content = text.length > 32769 ? <p>{text}</p> : format(Lexer.lex(text, { gfm: true }))
  } catch {
    content = <p>{text}</p>
  }
  return <article className="dsh-chef-prose">
    {shortened && <div className="dsh-chef-notice">{t('report.shortened')}</div>}
    {content}
  </article>
})
