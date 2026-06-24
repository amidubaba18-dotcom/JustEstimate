import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { Platform } from 'react-native'

export async function generateEstimatePdf({ businessName, contact, clientName, lineItems, laborItems, itemsTotal, laborTotal, grandTotal }) {
  // Web fallback — print doesn't work in browser
  if (Platform.OS === 'web') {
    const estimateId = 'EST-' + Date.now().toString().slice(-6).toUpperCase()
    const today = new Date().toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric',
    })

    const itemsRows = lineItems.map(item => `
            <tr>
                <td>${item.name}</td>
                <td style="text-align:center">${item.qty || 1}</td>
                <td style="text-align:right">${Number(item.price).toFixed(2)}</td>
                <td style="text-align:right;font-weight:600">${(Number(item.price) * Number(item.qty || 1)).toFixed(2)}</td>
            </tr>
        `).join('')

    const laborRows = laborItems
      .filter(item => Number(item.amount) > 0)
      .map(item => `
                <tr style="background:#fffbeb">
                    <td colspan="2">${item.description}</td>
                    <td style="text-align:right;color:#9ca3af">—</td>
                    <td style="text-align:right;font-weight:600">${Number(item.amount).toFixed(2)}</td>
                </tr>
            `).join('')

    const hasLabor = laborItems.some(item => Number(item.amount) > 0)

    const html = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><title>Estimate</title></head>
        <body style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;color:#1a1a2e;padding:24px;max-width:360px;margin:0 auto">
            <div style="text-align:center;margin-bottom:20px;padding-bottom:16px;border-bottom:2px solid #1e3a5f">
                <div style="font-size:18px;font-weight:800;color:#1e3a5f">${businessName || 'Your Business'}</div>
                <div style="font-size:11px;color:#6b7280;margin-top:2px">${contact || ''}</div>
            </div>
            <div style="display:flex;justify-content:space-between;margin:16px 0;font-size:12px">
                <div><div style="color:#9ca3af;text-transform:uppercase;font-size:10px;letter-spacing:0.5px">Estimate</div><div style="color:#1e3a5f;font-weight:600">${estimateId}</div></div>
                <div style="text-align:right"><div style="color:#9ca3af;text-transform:uppercase;font-size:10px;letter-spacing:0.5px">Date</div><div style="color:#1e3a5f;font-weight:600">${today}</div></div>
            </div>
            <div style="margin-bottom:16px"><div style="color:#9ca3af;text-transform:uppercase;font-size:10px;letter-spacing:0.5px">Prepared For</div><div style="font-size:15px;font-weight:700;color:#1e3a5f">${clientName}</div></div>
            <table style="width:100%;border-collapse:collapse;font-size:13px">
                <thead><tr style="background:#1e3a5f;color:#fff">
                    <th style="padding:8px 6px;font-size:10px;text-transform:uppercase;text-align:left;border-radius:6px 0 0 0">Item</th>
                    <th style="padding:8px 6px;font-size:10px;text-transform:uppercase;text-align:center">Qty</th>
                    <th style="padding:8px 6px;font-size:10px;text-transform:uppercase;text-align:right">Unit</th>
                    <th style="padding:8px 6px;font-size:10px;text-transform:uppercase;text-align:right;border-radius:0 6px 0 0">Amt</th>
                </tr></thead>
                <tbody>${itemsRows}${laborRows}</tbody>
            </table>
            <div style="margin-top:16px;padding:14px;background:#f8fafc;border-radius:10px">
                <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px"><span style="color:#64748b">Materials</span><span style="color:#1e3a5f;font-weight:600">GHS ${itemsTotal.toFixed(2)}</span></div>
                ${hasLabor ? `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px"><span style="color:#64748b">Labor</span><span style="color:#1e3a5f;font-weight:600">GHS ${laborTotal.toFixed(2)}</span></div>` : ''}
                <div style="display:flex;justify-content:space-between;padding-top:10px;margin-top:8px;border-top:2px solid #1e3a5f">
                    <span style="font-size:14px;font-weight:700;color:#1e3a5f">Total Due</span>
                    <span style="font-size:18px;font-weight:800;color:#1e3a5f">GHS ${grandTotal.toFixed(2)}</span>
                </div>
            </div>
            <div style="margin-top:24px;text-align:center;font-size:10px;color:#d1d5db">JustEstimate</div>
        </body>
        </html>
        `

    // Open in new tab for printing/saving
    const printWindow = window.open('', '_blank')
    if (printWindow) {
      printWindow.document.write(html)
      printWindow.document.close()
      printWindow.focus()
      printWindow.print()
    } else {
      alert('Please allow popups to print the estimate')
    }
    return
  }

  // Native (iOS/Android)
  const estimateId = 'EST-' + Date.now().toString().slice(-6).toUpperCase()
  const today = new Date().toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })

  const itemsRows = lineItems.map(item => `
        <tr>
            <td>${item.name}</td>
            <td style="text-align:center">${item.qty || 1}</td>
            <td style="text-align:right">${Number(item.price).toFixed(2)}</td>
            <td style="text-align:right;font-weight:600">${(Number(item.price) * Number(item.qty || 1)).toFixed(2)}</td>
        </tr>
    `).join('')

  const laborRows = laborItems
    .filter(item => Number(item.amount) > 0)
    .map(item => `
            <tr style="background:#fffbeb">
                <td colspan="2">${item.description}</td>
                <td style="text-align:right;color:#9ca3af">—</td>
                <td style="text-align:right;font-weight:600">${Number(item.amount).toFixed(2)}</td>
            </tr>
        `).join('')

  const hasLabor = laborItems.some(item => Number(item.amount) > 0)

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            * { margin:0; padding:0; box-sizing:border-box }
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color: #1a1a2e;
                padding: 24px;
                max-width: 360px;
                margin: 0 auto;
            }
            .top {
                text-align: center;
                margin-bottom: 20px;
                padding-bottom: 16px;
                border-bottom: 2px solid #1e3a5f;
            }
            .biz { font-size: 18px; font-weight: 800; color: #1e3a5f }
            .contact { font-size: 11px; color: #6b7280; margin-top: 2px }
            .meta { display:flex; justify-content:space-between; margin: 16px 0; font-size: 12px }
            .meta-label { color: #9ca3af; text-transform: uppercase; font-size: 10px; letter-spacing: 0.5px }
            .meta-value { color: #1e3a5f; font-weight: 600 }
            .client { margin-bottom: 16px }
            .client-name { font-size: 15px; font-weight: 700; color: #1e3a5f }

            table { width: 100%; border-collapse: collapse; font-size: 13px }
            th {
                background: #1e3a5f;
                color: #fff;
                padding: 8px 6px;
                font-size: 10px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                font-weight: 600;
            }
            th:first-child { text-align: left; border-radius: 6px 0 0 0 }
            th:last-child { border-radius: 0 6px 0 0 }
            td {
                padding: 8px 6px;
                border-bottom: 1px solid #f3f4f6;
            }
            td:first-child { text-align: left }
            tr:last-child td { border-bottom: none }

            .totals {
                margin-top: 16px;
                padding: 14px;
                background: #f8fafc;
                border-radius: 10px;
            }
            .t-row {
                display: flex;
                justify-content: space-between;
                padding: 4px 0;
                font-size: 13px;
            }
            .t-label { color: #64748b }
            .t-val { color: #1e3a5f; font-weight: 600 }
            .t-grand {
                display: flex;
                justify-content: space-between;
                padding-top: 10px;
                margin-top: 8px;
                border-top: 2px solid #1e3a5f;
            }
            .t-grand-label { font-size: 14px; font-weight: 700; color: #1e3a5f }
            .t-grand-val { font-size: 18px; font-weight: 800; color: #1e3a5f }

            .footer {
                margin-top: 24px;
                text-align: center;
                font-size: 10px;
                color: #d1d5db;
            }
        </style>
    </head>
    <body>
        <div class="top">
            <div class="biz">${businessName || 'Your Business'}</div>
            <div class="contact">${contact || ''}</div>
        </div>

        <div class="meta">
            <div>
                <div class="meta-label">Estimate</div>
                <div class="meta-value">${estimateId}</div>
            </div>
            <div style="text-align:right">
                <div class="meta-label">Date</div>
                <div class="meta-value">${today}</div>
            </div>
        </div>

        <div class="client">
            <div class="meta-label">Prepared For</div>
            <div class="client-name">${clientName}</div>
        </div>

        <table>
            <thead>
                <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th style="text-align:right">Unit</th>
                    <th style="text-align:right">Amt</th>
                </tr>
            </thead>
            <tbody>
                ${itemsRows}
                ${laborRows}
            </tbody>
        </table>

        <div class="totals">
            <div class="t-row">
                <span class="t-label">Materials</span>
                <span class="t-val">GHS ${itemsTotal.toFixed(2)}</span>
            </div>
            ${hasLabor ? `
            <div class="t-row">
                <span class="t-label">Labor</span>
                <span class="t-val">GHS ${laborTotal.toFixed(2)}</span>
            </div>
            ` : ''}
            <div class="t-grand">
                <span class="t-grand-label">Total Due</span>
                <span class="t-grand-val">GHS ${grandTotal.toFixed(2)}</span>
            </div>
        </div>

        <div class="footer">JustEstimate</div>
    </body>
    </html>
    `

  try {
    const { uri } = await Print.printToFileAsync({ html })

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Estimate for ${clientName}`,
      })
    } else {
      alert('Sharing is not available on this device')
    }
  } catch (err) {
    console.log('PDF error:', err)
    alert('Could not generate PDF. Try again.')
  }
}