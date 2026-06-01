import { PREVIEW_FOOTER_PLACEHOLDER } from '../../utils/emailPreview'
import { getReadableTextColor, normalizeHexColor, OUTER_PREVIEW_BG } from '../../utils/emailColors'

export const DEFAULT_PREVIEW_PRIMARY = '#1E40AF'
export const DEFAULT_PREVIEW_SECONDARY = '#F8FAFC'

const CARD_MAX_WIDTH = 600
const BODY_TEXT_COLOR = '#1e293b'
const SUBJECT_COLOR = '#000000'

const EMAIL_FONT =
  "Roboto, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif"

const bodyHtmlClass =
  'max-w-none text-[14px] leading-[1.6] text-[#1e293b] [&_a]:text-[#1a73e8] [&_a]:underline [&_p]:mb-4 [&_p:last-child]:mb-0 [&_ul]:mb-4 [&_ol]:mb-4 [&_li]:mb-1'

function EmailPreviewShell({ className = '', children }) {
  return (
    <div
      className={`overflow-hidden rounded-sm ${className}`.trim()}
      style={{ backgroundColor: OUTER_PREVIEW_BG }}
    >
      <table
        role="presentation"
        cellPadding="0"
        cellSpacing="0"
        border={0}
        width="100%"
        style={{ backgroundColor: OUTER_PREVIEW_BG, borderCollapse: 'collapse' }}
      >
        <tbody>
          <tr>
            <td align="center" style={{ padding: '24px 16px' }}>
              <table
                role="presentation"
                cellPadding="0"
                cellSpacing="0"
                border={0}
                width="100%"
                style={{
                  maxWidth: CARD_MAX_WIDTH,
                  width: '100%',
                  backgroundColor: '#ffffff',
                  borderCollapse: 'collapse',
                  border: '1px solid #CBD5E1',
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <tbody>{children}</tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function EmailPreviewHeader({ primaryColor }) {
  const headerBg = normalizeHexColor(primaryColor, DEFAULT_PREVIEW_PRIMARY)

  return (
    <tr>
      <td
        align="center"
        style={{
          backgroundColor: headerBg,
          padding: '20px 24px',
        }}
      >
        <span
          style={{
            color: 'black',
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            fontFamily: EMAIL_FONT,
          }}
        >
          LEADSIOLOGY
        </span>
      </td>
    </tr>
  )
}

function EmailPreviewFooter({
  footer,
  footerPlaceholder = PREVIEW_FOOTER_PLACEHOLDER,
  secondaryColor,
}) {
  const footerBg = normalizeHexColor(secondaryColor, DEFAULT_PREVIEW_SECONDARY)
  const footerTrimmed = String(footer ?? '').trim()
  const hasFooter = Boolean(footerTrimmed)
  const textColor = hasFooter ? getReadableTextColor(footerBg) : '#94a3b8'
  const mutedOnDark = footerBg && getReadableTextColor(footerBg) === '#ffffff'

  return (
    <tr>
      <td
        align="center"
        style={{
          backgroundColor: footerBg,
          padding: '20px 28px',
          verticalAlign: 'top',
        }}
      >
        <p
          style={{
            margin: 0,
            whiteSpace: 'pre-wrap',
            fontSize: 13,
            lineHeight: 1.55,
            color: hasFooter ? textColor : mutedOnDark ? '#cbd5e1' : '#94a3b8',
            fontStyle: hasFooter ? 'normal' : 'italic',
            textAlign: 'center',
            fontFamily: EMAIL_FONT,
          }}
        >
          {hasFooter ? footerTrimmed : footerPlaceholder}
        </p>
      </td>
    </tr>
  )
}

function EmailPreviewSubject({ subject }) {
  return (
    <p
      style={{
        margin: '0 0 20px',
        fontSize: 18,
        fontWeight: 600,
        lineHeight: 1.4,
        color: SUBJECT_COLOR,
        fontFamily: EMAIL_FONT,
      }}
    >
      {subject || '(No subject)'}
    </p>
  )
}

/**
 * Formal email preview — mirrors the table-based HTML layout used in sent emails.
 */
export function FormalEmailPreview({
  subject,
  primaryColor = DEFAULT_PREVIEW_PRIMARY,
  secondaryColor = DEFAULT_PREVIEW_SECONDARY,
  footer = '',
  footerPlaceholder = PREVIEW_FOOTER_PLACEHOLDER,
  logoUrl = '',
  bodyHtml = '',
  emptyBodyHtml = '<p style="color:#94a3b8;font-style:italic;margin:0">(No body HTML)</p>',
  className = '',
}) {
  const logoTrimmed = String(logoUrl ?? '').trim()

  return (
    <EmailPreviewShell className={className}>
      <EmailPreviewHeader primaryColor={primaryColor} />
      <tr>
        <td style={{ padding: '28px 32px 24px', verticalAlign: 'top', backgroundColor: '#ffffff' }}>
          <EmailPreviewSubject subject={subject} />
          {logoTrimmed ? (
            <img
              src={logoTrimmed}
              alt="Logo"
              style={{
                display: 'block',
                maxHeight: 48,
                maxWidth: '100%',
                marginBottom: 20,
                objectFit: 'contain',
              }}
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
          ) : null}
          <div
            className={bodyHtmlClass}
            style={{ color: BODY_TEXT_COLOR }}
            dangerouslySetInnerHTML={{
              __html: bodyHtml || emptyBodyHtml,
            }}
          />
        </td>
      </tr>
      <EmailPreviewFooter footer={footer} footerPlaceholder={footerPlaceholder} secondaryColor={secondaryColor} />
    </EmailPreviewShell>
  )
}

/**
 * Calendly booking email preview — same formal shell with CTA and fallback link.
 */
export function FormalCalendlyEmailPreview({
  subject,
  bodyText = '',
  footer = '',
  buttonText = 'Book a Meeting',
  calendlyUrl = '',
  personalizeLink = false,
  primaryColor = DEFAULT_PREVIEW_PRIMARY,
  secondaryColor = DEFAULT_PREVIEW_SECONDARY,
  className = '',
}) {
  const urlTrimmed = String(calendlyUrl ?? '').trim()
  const buttonBg = normalizeHexColor(primaryColor, DEFAULT_PREVIEW_PRIMARY)
  const buttonTextColor = getReadableTextColor(buttonBg)

  return (
    <EmailPreviewShell className={className}>
      <EmailPreviewHeader primaryColor={primaryColor} />
      <tr>
        <td style={{ padding: '28px 32px 24px', verticalAlign: 'top', backgroundColor: '#ffffff' }}>
          <EmailPreviewSubject subject={subject} />
          <p
            style={{
              margin: '0 0 24px',
              whiteSpace: 'pre-wrap',
              fontSize: 14,
              lineHeight: 1.6,
              color: BODY_TEXT_COLOR,
              fontFamily: EMAIL_FONT,
            }}
          >
            {bodyText || '(No body)'}
          </p>
          <table role="presentation" cellPadding="0" cellSpacing="0" border={0} width="100%">
            <tbody>
              <tr>
                <td align="center" style={{ paddingBottom: urlTrimmed ? 16 : 0 }}>
                  <a
                    href={urlTrimmed || '#'}
                    onClick={(e) => e.preventDefault()}
                    style={{
                      display: 'inline-block',
                      backgroundColor: buttonBg,
                      color: buttonTextColor,
                      padding: '12px 32px',
                      borderRadius: 4,
                      fontSize: 14,
                      fontWeight: 600,
                      textDecoration: 'none',
                      fontFamily: EMAIL_FONT,
                    }}
                  >
                    {buttonText || 'Book a Meeting'}
                  </a>
                </td>
              </tr>
              {urlTrimmed ? (
                <tr>
                  <td align="center" style={{ paddingTop: 4 }}>
                    <p
                      style={{
                        margin: '0 0 6px',
                        fontSize: 12,
                        lineHeight: 1.5,
                        color: '#64748b',
                        textAlign: 'center',
                        fontFamily: EMAIL_FONT,
                      }}
                    >
                      If the button does not work, copy and paste this link into your browser
                      {personalizeLink ? ' (personalized for demo contact)' : ''}:
                    </p>
                    <a
                      href={urlTrimmed}
                      onClick={(e) => e.preventDefault()}
                      style={{
                        display: 'inline-block',
                        fontSize: 12,
                        lineHeight: 1.45,
                        color: buttonBg,
                        wordBreak: 'break-all',
                        textAlign: 'center',
                        fontFamily: EMAIL_FONT,
                      }}
                    >
                      {urlTrimmed}
                    </a>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </td>
      </tr>
      <EmailPreviewFooter footer={footer} footerPlaceholder="—" secondaryColor={secondaryColor} />
    </EmailPreviewShell>
  )
}

export function EmailPreviewDemoHint({ className = '' }) {
  return (
    <p className={`mt-2 text-xs text-slate-500 ${className}`.trim()}>
      Preview replaces{' '}
      <code className="rounded bg-slate-100 px-1 text-slate-900">{'{{firstName}}'}</code>,{' '}
      <code className="rounded bg-slate-100 px-1 text-slate-900">{'{{lastName}}'}</code>,{' '}
      <code className="rounded bg-slate-100 px-1 text-slate-900">{'{{email}}'}</code>,{' '}
      <code className="rounded bg-slate-100 px-1 text-slate-900">{'{{companyName}}'}</code>, and{' '}
      <code className="rounded bg-slate-100 px-1 text-slate-900">{'{{phone}}'}</code> with John, Doe,
      john@example.com, Demo Company, and 123456789.
    </p>
  )
}
