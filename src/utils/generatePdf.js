import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { Alert, Platform, Share } from 'react-native'

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
}

function resolveEstimateId(data) {
    if (data.estimateId) return data.estimateId
    if (data.id) return 'EST-' + String(data.id).slice(-6).toUpperCase()
    return 'EST-' + Date.now().toString().slice(-6).toUpperCase()
}

function resolveEstimateDate(data) {
    if (data.date) return data.date
    return new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

function buildEstimateHtml({
    businessName,
    contact,
    clientName,
    lineItems,
    laborItems,
    itemsTotal,
    laborTotal,
    grandTotal,
    vatRate,
    vatAmount,
    estimateId,
    today,
}) {
    const itemsRows = lineItems.map((item, i) => {
        const qty = Number(item.qty || 1)
        const price = Number(item.price)
        const lineTotal = price * qty
        const bg = i % 2 === 0 ? '#ffffff' : '#f8fafc'
        return `
            <tr style="background:${bg}">
                <td class="col-item">${escapeHtml(item.name)}</td>
                <td class="col-qty">${qty}</td>
                <td class="col-unit">GHS ${price.toFixed(2)}</td>
                <td class="col-amt">GHS ${lineTotal.toFixed(2)}</td>
            </tr>`
    }).join('')

    const laborRows = laborItems
        .filter(item => Number(item.amount) > 0)
        .map(item => `
            <tr style="background:#fffbeb">
                <td class="col-item">${escapeHtml(item.description)}</td>
                <td class="col-qty">—</td>
                <td class="col-unit">—</td>
                <td class="col-amt">GHS ${Number(item.amount).toFixed(2)}</td>
            </tr>`)
        .join('')

    const hasLabor = laborItems.some(item => Number(item.amount) > 0)
    const vat = Number(vatAmount) || 0
    const totalDue = Number(grandTotal) + vat

    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Estimate ${estimateId}</title>
    <style>
        @page {
            size: letter;
            margin: 0.5in;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }

        html, body {
            width: 100%;
            min-height: 100%;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            background: #ffffff;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }

        .page {
            width: 100%;
            max-width: 100%;
            padding: 0;
        }

        /* ── Header banner ── */
        .banner {
            background: linear-gradient(135deg, #1e3a5f 0%, #2d4e73 100%);
            border-radius: 12px;
            padding: 28px 32px;
            color: #ffffff;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 28px;
        }
        .banner-left { flex: 1; }
        .banner-right { text-align: right; }
        .biz-name {
            font-size: 28px;
            font-weight: 800;
            color: #f5a623;
            letter-spacing: -0.5px;
            line-height: 1.2;
        }
        .biz-contact {
            font-size: 13px;
            color: #94a3b8;
            margin-top: 6px;
        }
        .doc-type {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 2px;
            text-transform: uppercase;
            color: #94a3b8;
            margin-bottom: 4px;
        }
        .doc-id {
            font-size: 20px;
            font-weight: 700;
            color: #ffffff;
        }
        .doc-date {
            font-size: 13px;
            color: #cbd5e1;
            margin-top: 8px;
        }

        /* ── Client block ── */
        .client-block {
            background: #f8fafc;
            border-left: 4px solid #f5a623;
            border-radius: 0 10px 10px 0;
            padding: 18px 24px;
            margin-bottom: 28px;
        }
        .client-label {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1.5px;
            text-transform: uppercase;
            color: #94a3b8;
            margin-bottom: 6px;
        }
        .client-name {
            font-size: 22px;
            font-weight: 800;
            color: #1e3a5f;
        }

        /* ── Table ── */
        .section-title {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1.5px;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 10px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 14px;
            margin-bottom: 28px;
        }
        thead tr {
            background: #1e3a5f;
            color: #ffffff;
        }
        th {
            padding: 14px 16px;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1px;
            text-transform: uppercase;
            text-align: left;
        }
        th:first-child { border-radius: 8px 0 0 0; }
        th:last-child { border-radius: 0 8px 0 0; text-align: right; }
        th.col-qty, th.col-unit { text-align: center; }
        td {
            padding: 13px 16px;
            border-bottom: 1px solid #e2e8f0;
            vertical-align: middle;
        }
        .col-item { font-weight: 600; color: #1e293b; }
        .col-qty { text-align: center; color: #475569; font-weight: 600; }
        .col-unit { text-align: center; color: #64748b; }
        .col-amt { text-align: right; font-weight: 700; color: #1e3a5f; }
        tr:last-child td { border-bottom: none; }

        /* ── Totals ── */
        .totals-wrap {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 36px;
        }
        .totals-box {
            width: 320px;
            background: #f8fafc;
            border-radius: 12px;
            padding: 20px 24px;
            border: 1px solid #e2e8f0;
        }
        .t-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 7px 0;
            font-size: 14px;
        }
        .t-label { color: #64748b; font-weight: 500; }
        .t-val { color: #1e3a5f; font-weight: 700; }
        .t-grand {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 14px;
            padding-top: 16px;
            border-top: 3px solid #1e3a5f;
        }
        .t-grand-label {
            font-size: 16px;
            font-weight: 800;
            color: #1e3a5f;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .t-grand-val {
            font-size: 26px;
            font-weight: 900;
            color: #f5a623;
        }

        /* ── Footer ── */
        .footer {
            border-top: 1px solid #e2e8f0;
            padding-top: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .footer-note {
            font-size: 12px;
            color: #94a3b8;
            font-style: italic;
        }
        .footer-brand {
            font-size: 12px;
            font-weight: 700;
            color: #cbd5e1;
            letter-spacing: 0.5px;
        }
        .footer-brand span { color: #f5a623; }
    </style>
</head>
<body>
    <div class="page">
        <div class="banner">
            <div class="banner-left">
                <div class="biz-name">${escapeHtml(businessName || 'Your Business')}</div>
                ${contact ? `<div class="biz-contact">${escapeHtml(contact)}</div>` : ''}
            </div>
            <div class="banner-right">
                <div class="doc-type">Estimate</div>
                <div class="doc-id">${estimateId}</div>
                <div class="doc-date">${today}</div>
            </div>
        </div>

        <div class="client-block">
            <div class="client-label">Prepared For</div>
            <div class="client-name">${escapeHtml(clientName)}</div>
        </div>

        <div class="section-title">Line Items</div>
        <table>
            <thead>
                <tr>
                    <th>Item / Description</th>
                    <th class="col-qty">Qty</th>
                    <th class="col-unit">Unit Price</th>
                    <th>Amount</th>
                </tr>
            </thead>
            <tbody>
                ${itemsRows || `<tr><td colspan="4" style="text-align:center;color:#94a3b8;padding:24px">No items</td></tr>`}
                ${laborRows}
            </tbody>
        </table>

        <div class="totals-wrap">
            <div class="totals-box">
                <div class="t-row">
                    <span class="t-label">Materials</span>
                    <span class="t-val">GHS ${Number(itemsTotal).toFixed(2)}</span>
                </div>
                ${hasLabor ? `
                <div class="t-row">
                    <span class="t-label">Labor</span>
                    <span class="t-val">GHS ${Number(laborTotal).toFixed(2)}</span>
                </div>` : ''}
                ${vat > 0 ? `
                <div class="t-row">
                    <span class="t-label">VAT (${Number(vatRate || 0)}%)</span>
                    <span class="t-val">GHS ${vat.toFixed(2)}</span>
                </div>` : ''}
                <div class="t-grand">
                    <span class="t-grand-label">Total Due</span>
                    <span class="t-grand-val">GHS ${totalDue.toFixed(2)}</span>
                </div>
            </div>
        </div>

        <div class="footer">
            <div class="footer-note">Thank you for your business.</div>
            <div class="footer-brand">Powered by <span>EstimatePro</span></div>
        </div>
    </div>
</body>
</html>`
}

export function buildEstimateText({
    businessName,
    contact,
    clientName,
    lineItems,
    laborItems,
    itemsTotal,
    laborTotal,
    grandTotal,
    vatRate,
    vatAmount,
    id,
    date,
}) {
    const estimateId = resolveEstimateId({ id })
    const today = resolveEstimateDate({ date })

    const vat = Number(vatAmount) || 0
    const totalDue = Number(grandTotal) + vat

    const lines = [
        `*${businessName || 'Your Business'}*`,
        contact ? contact : null,
        '',
        `*ESTIMATE ${estimateId}*`,
        `Date: ${today}`,
        `Client: *${clientName}*`,
        '',
        '*MATERIALS*',
    ].filter(line => line !== null)

    lineItems.forEach(item => {
        const qty = Number(item.qty || 1)
        const price = Number(item.price)
        const lineTotal = price * qty
        lines.push(`• ${item.name} — ${qty} x GHS ${price.toFixed(2)} = GHS ${lineTotal.toFixed(2)}`)
    })

    if (lineItems.length === 0) {
        lines.push('• No materials')
    }

    const activeLabor = laborItems.filter(item => Number(item.amount) > 0)
    if (activeLabor.length > 0) {
        lines.push('', '*LABOR*')
        activeLabor.forEach(item => {
            lines.push(`• ${item.description} — GHS ${Number(item.amount).toFixed(2)}`)
        })
    }

    lines.push(
        '',
        `Materials: GHS ${Number(itemsTotal).toFixed(2)}`,
        `Labor: GHS ${Number(laborTotal).toFixed(2)}`,
        vat > 0 ? `VAT (${Number(vatRate || 0)}%): GHS ${vat.toFixed(2)}` : null,
        `*TOTAL: GHS ${totalDue.toFixed(2)}*`,
        '',
        '_Sent via EstimatePro_',
    )

    return lines.filter(line => line !== null).join('\n')
}

export async function shareEstimateAsText(estimateData) {
    const message = buildEstimateText(estimateData)

    if (Platform.OS === 'web') {
        if (navigator.share) {
            await navigator.share({
                title: `Estimate for ${estimateData.clientName}`,
                text: message,
            })
        } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(message)
            alert('Estimate copied to clipboard')
        } else {
            alert(message)
        }
        return
    }

    await Share.share({
        message,
        title: `Estimate for ${estimateData.clientName}`,
    })
}

export function showEstimateExportOptions(estimateData, options = {}) {
    Alert.alert(
        'Export Estimate',
        `Share estimate for ${estimateData.clientName}`,
        [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'PDF',
                onPress: () => generateEstimatePdf(estimateData),
            },
            {
                text: 'Image',
                onPress: () => {
                    if (Platform.OS === 'web' || !options.onImage) {
                        generateEstimateImage(estimateData)
                    } else {
                        options.onImage()
                    }
                },
            },
            {
                text: 'Text Summary',
                onPress: () => shareEstimateAsText(estimateData),
            },
        ],
    )
}

export function generateEstimateImage({
    businessName,
    contact,
    clientName,
    lineItems,
    laborItems,
    itemsTotal,
    laborTotal,
    grandTotal,
    vatRate,
    vatAmount,
    id,
    date,
}) {
    if (Platform.OS !== 'web') {
        alert('Image export is not available here. Use the export menu in the app.')
        return
    }

    const estimateId = resolveEstimateId({ id })
    const today = resolveEstimateDate({ date })

    const html = buildEstimateHtml({
        businessName,
        contact,
        clientName,
        lineItems,
        laborItems,
        itemsTotal,
        laborTotal,
        grandTotal,
        vatRate,
        vatAmount,
        estimateId,
        today,
    })

    const printWindow = window.open('', '_blank')
    if (printWindow) {
        printWindow.document.write(html)
        printWindow.document.close()
        printWindow.focus()
        alert('Use your browser\u2019s screenshot or \u201cSave as PDF\u201d to save this as an image.')
    } else {
        alert('Please allow popups to export the estimate')
    }
}

export async function generateEstimatePdf({
    businessName,
    contact,
    clientName,
    lineItems,
    laborItems,
    itemsTotal,
    laborTotal,
    grandTotal,
    vatRate,
    vatAmount,
    id,
    date,
}) {
    const estimateId = resolveEstimateId({ id })
    const today = resolveEstimateDate({ date })

    const html = buildEstimateHtml({
        businessName,
        contact,
        clientName,
        lineItems,
        laborItems,
        itemsTotal,
        laborTotal,
        grandTotal,
        vatRate,
        vatAmount,
        estimateId,
        today,
    })

    if (Platform.OS === 'web') {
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

    try {
        const { uri } = await Print.printToFileAsync({
            html,
            width: 612,
            height: 792,
            margins: {
                top: 36,
                bottom: 36,
                left: 36,
                right: 36,
            },
        })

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
