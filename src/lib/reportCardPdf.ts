import { jsPDF } from 'jspdf';
import { computeAttendanceStats, type TermResultSummary } from './academicHelpers';
import { escHtml, formatDateShort, printHtmlDocument } from './utils';
import type { StudentPortalBundle } from '../types/portal';

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadReportCardPdf(
  bundle: StudentPortalBundle,
  termSummary: TermResultSummary
): Promise<void> {
  if (!termSummary.isPublished || termSummary.results.length === 0) {
    throw new Error('Only published terminal results can be downloaded as a report card.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const schoolName = bundle.schoolProfile?.name || 'Indomitable Genius Academy';
  const schoolMotto = bundle.schoolProfile?.motto || 'Excellence, Integrity & Innovation';
  const schoolAddress = bundle.schoolProfile?.address || '';
  const schoolContact = [bundle.schoolProfile?.phone, bundle.schoolProfile?.email]
    .filter(Boolean)
    .join('  |  ');

  // Top Header Banner (Deep Navy)
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Sky Blue & Subtle Crimson accent strips
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 34, pageWidth, 1.5, 'F');
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 35.5, pageWidth, 0.7, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(schoolName.toUpperCase(), margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(186, 230, 253);
  doc.text(schoolMotto, margin, 20);

  if (schoolAddress || schoolContact) {
    doc.setFontSize(8);
    doc.setTextColor(226, 232, 240);
    doc.text([schoolAddress, schoolContact].filter(Boolean).join('  •  '), margin, 27, {
      maxWidth: contentWidth,
    });
  }

  // Document Title Row
  let y = 45;
  doc.setTextColor(11, 31, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('OFFICIAL TERMINAL ACADEMIC REPORT CARD', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const pubDate = termSummary.publication?.published_at
    ? `Published: ${formatDateShort(termSummary.publication.published_at)}`
    : '';
  if (pubDate) {
    doc.text(pubDate, pageWidth - margin, y, { align: 'right' });
  }

  y += 6;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Student Dossier Box
  const photoBoxSize = 26;
  const infoWidth = contentWidth - photoBoxSize - 6;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, infoWidth, 32, 2, 2, 'FD');

  const student = bundle.student;
  const sessionName = bundle.academicSession?.name || 'Current Session';
  const className = bundle.schoolClass?.name || student.class_name || '—';
  const teacherName = bundle.schoolClass?.teacher_name || '—';

  const leftFields: Array<[string, string]> = [
    ['Student Name', student.full_name],
    ['Student ID', student.student_code],
    ['Class', className],
    ['Class Teacher', teacherName],
  ];

  const rightFields: Array<[string, string]> = [
    ['Academic Session', sessionName],
    ['Term', termSummary.term],
    ['Enrollment Type', student.student_type],
    ['Gender', student.gender],
  ];

  let rowY = y + 6.5;
  for (let i = 0; i < leftFields.length; i += 1) {
    const [lLabel, lVal] = leftFields[i];
    const [rLabel, rVal] = rightFields[i];

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`${lLabel}:`, margin + 4, rowY);
    doc.text(`${rLabel}:`, margin + infoWidth / 2 + 2, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(lVal, margin + 30, rowY, { maxWidth: infoWidth / 2 - 32 });
    doc.text(rVal, margin + infoWidth / 2 + 30, rowY, {
      maxWidth: infoWidth / 2 - 34,
    });

    rowY += 6.8;
  }

  // Student Photo Box
  const photoX = margin + infoWidth + 6;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(photoX, y, photoBoxSize, 32, 2, 2, 'FD');

  let embeddedPhoto = false;
  if (student.photo_url) {
    const dataUrl = await loadImageAsDataUrl(student.photo_url);
    if (dataUrl) {
      try {
        const format = dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(dataUrl, format, photoX + 1, y + 1, photoBoxSize - 2, 30);
        embeddedPhoto = true;
      } catch {
        embeddedPhoto = false;
      }
    }
  }

  if (!embeddedPhoto) {
    const initials = student.full_name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(11, 31, 58);
    doc.text(initials || 'IGA', photoX + photoBoxSize / 2, y + 17, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(student.student_code, photoX + photoBoxSize / 2, y + 23, { align: 'center' });
  }

  y += 38;

  // Term Attendance Summary Bar
  const attendanceStats = computeAttendanceStats(bundle.attendance, termSummary.term);
  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(186, 230, 253);
  doc.roundedRect(margin, y, contentWidth, 12, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(11, 31, 58);
  doc.text('TERM ATTENDANCE:', margin + 4, y + 7.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  const attText =
    attendanceStats.totalDays > 0
      ? `School Days: ${attendanceStats.totalDays}    |    Present: ${attendanceStats.presentDays}    |    Absent: ${attendanceStats.absentDays}    |    Attendance Rate: ${attendanceStats.percentage}%`
      : 'No attendance records logged for this term.';
  doc.text(attText, margin + 40, y + 7.5);

  y += 18;

  // Subject Scores Table Header
  const colWidths = [64, 22, 22, 24, 18, 32]; // sum = 182 (A4 210 - 28)
  const colX = [
    margin,
    margin + colWidths[0],
    margin + colWidths[0] + colWidths[1],
    margin + colWidths[0] + colWidths[1] + colWidths[2],
    margin + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3],
    margin + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4],
  ];

  doc.setFillColor(11, 31, 58);
  doc.rect(margin, y, contentWidth, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('SUBJECT', colX[0] + 3, y + 6);
  doc.text('CA (30)', colX[1] + colWidths[1] / 2, y + 6, { align: 'center' });
  doc.text('EXAM (70)', colX[2] + colWidths[2] / 2, y + 6, { align: 'center' });
  doc.text('TOTAL (100)', colX[3] + colWidths[3] / 2, y + 6, { align: 'center' });
  doc.text('GRADE', colX[4] + colWidths[4] / 2, y + 6, { align: 'center' });
  doc.text('REMARK', colX[5] + 3, y + 6);

  y += 9;

  for (let idx = 0; idx < termSummary.results.length; idx += 1) {
    const row = termSummary.results[idx];
    if (y > 255) {
      doc.addPage();
      y = 20;
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentWidth, 8.5, 'F');
    }

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 8.5, pageWidth - margin, y + 8.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(row.subject_name, colX[0] + 3, y + 5.7, { maxWidth: colWidths[0] - 5 });

    doc.setFont('helvetica', 'normal');
    doc.text(String(row.test_score), colX[1] + colWidths[1] / 2, y + 5.7, { align: 'center' });
    doc.text(String(row.exam_score), colX[2] + colWidths[2] / 2, y + 5.7, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.text(String(row.total_score), colX[3] + colWidths[3] / 2, y + 5.7, { align: 'center' });

    if (row.grade === 'F') {
      doc.setTextColor(185, 28, 28);
    } else {
      doc.setTextColor(11, 31, 58);
    }
    doc.text(row.grade, colX[4] + colWidths[4] / 2, y + 5.7, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(row.remark, colX[5] + 3, y + 5.7, { maxWidth: colWidths[5] - 4 });

    y += 8.5;
  }

  y += 6;
  if (y > 245) {
    doc.addPage();
    y = 20;
  }

  // Academic Summary Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD');

  const avgText = termSummary.average !== null ? `${termSummary.average}%` : '—';
  const summaryCols = [
    ['Subjects Assessed', String(termSummary.results.length)],
    ['Aggregate Score', `${termSummary.totalObtained} / ${termSummary.totalPossible}`],
    ['Term Average', avgText],
    ['Overall Grade', termSummary.overallGrade],
  ];

  const boxColW = contentWidth / 4;
  summaryCols.forEach(([label, value], i) => {
    const cx = margin + boxColW * i + 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(label, cx, y + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(11, 31, 58);
    doc.text(value, cx, y + 17);
  });

  y += 34;

  // Grading Key & Signatures
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Grading Key: A (70-100) Excellent  •  B (60-69) Very Good  •  C (50-59) Good  •  D (45-49) Fair  •  E (40-44) Pass  •  F (0-39) Needs Improvement',
    margin,
    y
  );

  y += 18;
  doc.setDrawColor(148, 163, 184);
  doc.line(margin, y, margin + 62, y);
  doc.line(pageWidth - margin - 62, y, pageWidth - margin, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`Class Teacher: ${teacherName}`, margin, y + 5);
  doc.text(
    termSummary.publication?.published_by_name
      ? `Authorized by: ${termSummary.publication.published_by_name}`
      : 'School Administrator',
    pageWidth - margin - 62,
    y + 5
  );

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Generated from Indomitable Genius Academy Student Portal  •  Student ID: ${student.student_code}`,
    pageWidth / 2,
    286,
    { align: 'center' }
  );

  const safeCode = student.student_code.replace(/[^A-Za-z0-9_-]/g, '_');
  const safeTerm = termSummary.term.replace(/\s+/g, '_');
  doc.save(`IGA_Report_Card_${safeCode}_${safeTerm}.pdf`);
}

export function printReportCardHtml(
  bundle: StudentPortalBundle,
  termSummary: TermResultSummary
): boolean {
  if (!termSummary.isPublished || termSummary.results.length === 0) {
    return false;
  }

  const schoolName = escHtml(bundle.schoolProfile?.name || 'Indomitable Genius Academy');
  const schoolMotto = escHtml(bundle.schoolProfile?.motto || '');
  const schoolAddress = escHtml(bundle.schoolProfile?.address || '');
  const schoolContact = escHtml(
    [bundle.schoolProfile?.phone, bundle.schoolProfile?.email].filter(Boolean).join(' · ')
  );
  const student = bundle.student;
  const attendanceStats = computeAttendanceStats(bundle.attendance, termSummary.term);

  const rowsHtml = termSummary.results
    .map(
      (r) => `
      <tr>
        <td>${escHtml(r.subject_name)}</td>
        <td class="num">${r.test_score}</td>
        <td class="num">${r.exam_score}</td>
        <td class="num bold">${r.total_score}</td>
        <td class="num bold ${r.grade === 'F' ? 'fail' : ''}">${escHtml(r.grade)}</td>
        <td>${escHtml(r.remark)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
  <html>
  <head>
    <meta charset="utf-8" />
    <title>IGA Report Card - ${escHtml(student.student_code)} - ${escHtml(termSummary.term)}</title>
    <style>
      body { font-family: Arial, sans-serif; color: #0f172a; margin: 28px; }
      .header { background: #0b1f3a; color: #fff; padding: 18px 22px; border-bottom: 4px solid #0284c7; }
      .header h1 { margin: 0 0 4px 0; font-size: 20px; letter-spacing: 0.4px; }
      .header p { margin: 2px 0; font-size: 12px; color: #bae6fd; }
      .title-row { display: flex; justify-content: space-between; align-items: baseline; margin: 18px 0 12px; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; }
      .title-row h2 { margin: 0; font-size: 15px; color: #0b1f3a; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px; background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; font-size: 13px; margin-bottom: 14px; }
      .att { background: #f0f9ff; border: 1px solid #bae6fd; padding: 10px 14px; font-size: 12.5px; margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; font-size: 13px; }
      th { background: #0b1f3a; color: #fff; text-align: left; padding: 9px 10px; font-size: 12px; }
      th.num, td.num { text-align: center; font-variant-numeric: tabular-nums; }
      td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
      tr:nth-child(even) td { background: #f8fafc; }
      .bold { font-weight: 700; }
      .fail { color: #b91c1c; }
      .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 16px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 12px; }
      .summary div span { display: block; font-size: 11px; color: #64748b; }
      .summary div strong { font-size: 16px; color: #0b1f3a; }
      .key { margin-top: 16px; font-size: 11px; color: #64748b; }
      @media print { body { margin: 12mm; } }
    </style>
  </head>
  <body>
    <div class="header">
      <h1>${schoolName}</h1>
      ${schoolMotto ? `<p>${schoolMotto}</p>` : ''}
      ${schoolAddress || schoolContact ? `<p>${schoolAddress}${schoolAddress && schoolContact ? ' · ' : ''}${schoolContact}</p>` : ''}
    </div>
    <div class="title-row">
      <h2>OFFICIAL TERMINAL ACADEMIC REPORT CARD</h2>
      <span>${termSummary.publication?.published_at ? `Published: ${escHtml(formatDateShort(termSummary.publication.published_at))}` : ''}</span>
    </div>
    <div class="grid">
      <div><strong>Student Name:</strong> ${escHtml(student.full_name)}</div>
      <div><strong>Academic Session:</strong> ${escHtml(bundle.academicSession?.name || '—')}</div>
      <div><strong>Student ID:</strong> ${escHtml(student.student_code)}</div>
      <div><strong>Term:</strong> ${escHtml(termSummary.term)}</div>
      <div><strong>Class:</strong> ${escHtml(bundle.schoolClass?.name || student.class_name || '—')}</div>
      <div><strong>Enrollment:</strong> ${escHtml(student.student_type)}</div>
      <div><strong>Class Teacher:</strong> ${escHtml(bundle.schoolClass?.teacher_name || '—')}</div>
      <div><strong>Gender:</strong> ${escHtml(student.gender)}</div>
    </div>
    <div class="att">
      <strong>Term Attendance:</strong>
      ${
        attendanceStats.totalDays > 0
          ? `School Days: ${attendanceStats.totalDays} · Present: ${attendanceStats.presentDays} · Absent: ${attendanceStats.absentDays} · Attendance Rate: ${attendanceStats.percentage}%`
          : 'No attendance records logged for this term.'
      }
    </div>
    <table>
      <thead>
        <tr>
          <th>Subject</th>
          <th class="num">CA (30)</th>
          <th class="num">Exam (70)</th>
          <th class="num">Total (100)</th>
          <th class="num">Grade</th>
          <th>Remark</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="summary">
      <div><span>Subjects Assessed</span><strong>${termSummary.results.length}</strong></div>
      <div><span>Aggregate Score</span><strong>${termSummary.totalObtained} / ${termSummary.totalPossible}</strong></div>
      <div><span>Term Average</span><strong>${termSummary.average !== null ? `${termSummary.average}%` : '—'}</strong></div>
      <div><span>Overall Grade</span><strong>${escHtml(termSummary.overallGrade)}</strong></div>
    </div>
    <div class="key">
      Grading Key: A (70–100) Excellent · B (60–69) Very Good · C (50–59) Good · D (45–49) Fair · E (40–44) Pass · F (0–39) Needs Improvement
    </div>
  </body>
  </html>`;

  return printHtmlDocument(html);
}
