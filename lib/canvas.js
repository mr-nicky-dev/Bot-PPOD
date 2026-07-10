import { createCanvas, loadImage, registerFont } from "canvas";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function generateCustomQris(qrisUrl, pushName, nominal) {
  try {
    const themeConf = global.ppobTheme || { mode: "dark", primary: "#3b82f6" };
    const isDark = themeConf.mode !== "light";

    const bg = isDark ? "#0f172a" : "#f1f5f9";
    const fg = isDark ? "#f8fafc" : "#0f172a";
    const accent = themeConf.primary || "#3b82f6";
    const cardBg = isDark ? "#1e293b" : "#ffffff";
    const qrisBg = "#ffffff";
    const mutedText = isDark ? "#94a3b8" : "#64748b";
    const dividerColor = isDark ? "#334155" : "#e2e8f0";

    const width = 800;
    const height = 1000;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    const roundRect = (ctx, x, y, width, height, radius, fill, stroke) => {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + width - radius, y);
      ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
      ctx.lineTo(x + width, y + height - radius);
      ctx.quadraticCurveTo(
        x + width,
        y + height,
        x + width - radius,
        y + height,
      );
      ctx.lineTo(x + radius, y + height);
      ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
      if (fill) ctx.fill();
      if (stroke) ctx.stroke();
    };

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    ctx.beginPath();
    ctx.arc(width / 2, 0, 400, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.08;
    ctx.fill();
    ctx.globalAlpha = 1.0;

    ctx.fillStyle = cardBg;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
    ctx.shadowBlur = 25;
    ctx.shadowOffsetY = 15;
    const cardX = 60;
    const cardWidth = width - cardX * 2;
    roundRect(ctx, cardX, 150, cardWidth, height - 260, 40, true, false);
    ctx.restore();

    ctx.fillStyle = accent;
    roundRect(
      ctx,
      cardX,
      150,
      cardWidth,
      140,
      { tl: 40, tr: 40, bl: 0, br: 0 },
      true,
      false,
    );

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = 'bold 36px "Segoe UI", Roboto, sans-serif';
    ctx.fillText("INVOICE PEMBAYARAN", width / 2, 235);

    ctx.font = 'bold 20px "Segoe UI", Roboto, sans-serif';
    ctx.globalAlpha = 0.85;
    ctx.fillText(`Official ${global.botName} Gateway`, width / 2, 265);
    ctx.globalAlpha = 1.0;

    let avatarLoaded = false;
    try {
      const thumbPath = path.join(__dirname, "../media/image/thumb.jpg");
      if (fs.existsSync(thumbPath)) {
        const avatar = await loadImage(thumbPath);
        const avatarSize = 120;
        const x = width / 2 - avatarSize / 2;
        const y = 80;

        const scale = Math.max(
          avatarSize / avatar.width,
          avatarSize / avatar.height,
        );
        const sWidth = avatarSize / scale;
        const sHeight = avatarSize / scale;
        const sx = (avatar.width - sWidth) / 2;
        const sy = (avatar.height - sHeight) / 2;

        ctx.save();

        ctx.beginPath();
        ctx.arc(
          x + avatarSize / 2,
          y + avatarSize / 2,
          avatarSize / 2 + 12,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = bg;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(
          x + avatarSize / 2,
          y + avatarSize / 2,
          avatarSize / 2 + 5,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = accent;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(
          x + avatarSize / 2,
          y + avatarSize / 2,
          avatarSize / 2,
          0,
          Math.PI * 2,
        );
        ctx.clip();
        ctx.drawImage(
          avatar,
          sx,
          sy,
          sWidth,
          sHeight,
          x,
          y,
          avatarSize,
          avatarSize,
        );
        ctx.restore();
        avatarLoaded = true;
      }
    } catch (e) {
      console.warn(`Could not load avatar for QRIS Canvas: ${e.message}`);
    }

    const qrisSize = 350;
    const qrisX = width / 2 - qrisSize / 2;
    const qrisY = 300;

    try {
      const qrisImage = await loadImage(qrisUrl);

      ctx.fillStyle = qrisBg;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.15)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;

      const qrisPadding = 20;
      roundRect(
        ctx,
        qrisX - qrisPadding,
        qrisY - qrisPadding,
        qrisSize + qrisPadding * 2,
        qrisSize + qrisPadding * 2,
        25,
        true,
        false,
      );
      ctx.restore();

      ctx.drawImage(qrisImage, qrisX, qrisY, qrisSize, qrisSize);
    } catch (err) {
      throw new Error(`Failed to load QRIS: ${err.message}`);
    }

    const detailsY = qrisY + qrisSize + 50;

    ctx.fillStyle = bg;
    const detailX = cardX + 30;
    const detailWidth = cardWidth - 60;
    roundRect(ctx, detailX, detailsY, detailWidth, 140, 20, true, false);

    ctx.fillStyle = mutedText;
    ctx.textAlign = "left";
    ctx.font = '20px "Segoe UI", Roboto, sans-serif';
    ctx.fillText(`Dibayar Oleh:`, detailX + 30, detailsY + 35);

    ctx.fillStyle = fg;
    ctx.font = 'bold 28px "Segoe UI", Roboto, sans-serif';
    let displayName = pushName || "Tamu";
    if (displayName.length > 15)
      displayName = displayName.substring(0, 15) + "...";
    ctx.fillText(displayName, detailX + 30, detailsY + 70);

    ctx.fillStyle = mutedText;
    ctx.textAlign = "right";
    ctx.font = '20px "Segoe UI", Roboto, sans-serif';
    ctx.fillText(`Total Tagihan:`, detailX + detailWidth - 30, detailsY + 35);

    const nominalText = `Rp ${nominal.toLocaleString("id-ID")}`;
    ctx.fillStyle = accent;
    ctx.font = 'bold 36px "Segoe UI", Roboto, sans-serif';
    ctx.fillText(nominalText, detailX + detailWidth - 30, detailsY + 72);

    ctx.strokeStyle = dividerColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(detailX + 30, detailsY + 95);
    ctx.lineTo(detailX + detailWidth - 30, detailsY + 95);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ef4444";
    ctx.font = 'bold 16px "Segoe UI", Roboto, sans-serif';
    ctx.fillText(
      `⏰ Waktu pembayaran berlaku 15 Menit`,
      width / 2,
      detailsY + 122,
    );

    ctx.font = '18px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = mutedText;
    ctx.fillText(
      `Scan menggunakan e-Wallet atau M-Banking apapun`,
      width / 2,
      height - 70,
    );

    ctx.font = 'bold 20px "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = mutedText;
    ctx.fillText(global.botName || "Elaina", width / 2, height - 40);

    return canvas.toBuffer("image/png");
  } catch (error) {
    console.error(`Canvas Error: ${error.message}`);
    throw error;
  }
}

export async function generateReceipt({
  title = "DEPOSIT BERHASIL",
  nominal,
  dateStr,
  method,
  trxId,
  name,
}) {
  const width = 600;
  const height = 800;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const themeConf = global.ppobTheme || { mode: "dark", primary: "#3b82f6" };
  const isDark = themeConf.mode !== "light";

  const bg = isDark ? "#0f172a" : "#f1f5f9";
  const cardBg = isDark ? "#1e293b" : "#ffffff";
  const textMain = isDark ? "#f8fafc" : "#1e293b";
  const textMuted = isDark ? "#94a3b8" : "#64748b";
  const dividerColor = isDark ? "#334155" : "#e2e8f0";
  const successColor = "#10b981";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const roundRect = (ctx, x, y, w, h, radius, fill, stroke) => {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  };

  ctx.save();
  ctx.shadowColor = "rgba(148, 163, 184, 0.2)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 15;
  ctx.fillStyle = cardBg;
  const cardMargin = 40;
  const cardWidth = width - cardMargin * 2;
  const cardHeight = height - cardMargin * 2;
  roundRect(
    ctx,
    cardMargin,
    cardMargin,
    cardWidth,
    cardHeight,
    30,
    true,
    false,
  );
  ctx.restore();

  const centerX = width / 2;
  const iconY = 140;

  ctx.beginPath();
  ctx.arc(centerX, iconY, 50, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(16, 185, 129, 0.15)";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(centerX, iconY, 35, 0, Math.PI * 2);
  ctx.fillStyle = successColor;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(centerX - 10, iconY + 5);
  ctx.lineTo(centerX - 2, iconY + 12);
  ctx.lineTo(centerX + 14, iconY - 8);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = textMuted;
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(title, centerX, iconY + 85);

  ctx.fillStyle = textMain;
  ctx.font = "bold 48px sans-serif";
  ctx.fillText(`Rp ${nominal.toLocaleString("id-ID")}`, centerX, iconY + 145);

  const dividerY = iconY + 200;
  ctx.beginPath();
  ctx.moveTo(cardMargin + 40, dividerY);
  ctx.lineTo(width - cardMargin - 40, dividerY);
  ctx.strokeStyle = dividerColor;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawRow = (label, value, yPos) => {
    ctx.textAlign = "left";
    ctx.fillStyle = textMuted;
    ctx.font = "18px sans-serif";
    ctx.fillText(label, cardMargin + 40, yPos);

    ctx.textAlign = "right";
    ctx.fillStyle = textMain;
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(value, width - cardMargin - 40, yPos);
  };

  let currentY = dividerY + 50;
  const rowHeight = 45;

  drawRow("Tanggal", dateStr, currentY);
  currentY += rowHeight;
  drawRow("Metode", method, currentY);
  currentY += rowHeight;
  drawRow("ID Transaksi", trxId, currentY);
  currentY += rowHeight;
  drawRow("Nama", name, currentY);
  currentY += rowHeight;

  const footerDividerY = cardMargin + cardHeight - 110;
  ctx.beginPath();
  ctx.moveTo(cardMargin + 40, footerDividerY);
  ctx.lineTo(width - cardMargin - 40, footerDividerY);
  ctx.strokeStyle = dividerColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = textMuted;
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(global.botName || "Elaina", centerX, footerDividerY + 45);

  ctx.font = "16px sans-serif";
  ctx.fillText(
    "Terima kasih telah menggunakan layanan kami",
    centerX,
    footerDividerY + 70,
  );

  return canvas.toBuffer("image/png");
}

export async function generatePpobReceipt({
  success = true,
  produk,
  target,
  tagihan,
  sn,
  refId,
  dateStr,
  name,
}) {
  const width = 600;
  const height = 820;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const themeConf = global.ppobTheme || { mode: "dark", primary: "#3b82f6" };
  const isDark = themeConf.mode !== "light";

  const bg = isDark ? "#0f172a" : "#f1f5f9";
  const cardBg = isDark ? "#1e293b" : "#ffffff";
  const textMain = isDark ? "#f8fafc" : "#1e293b";
  const textMuted = isDark ? "#94a3b8" : "#64748b";
  const dividerColor = isDark ? "#334155" : "#e2e8f0";
  const accent = themeConf.primary || "#3b82f6";
  const statusColor = success ? "#10b981" : "#ef4444";

  // Helper untuk Rounded Rect - Diperbaiki agar radius tidak overflow
  const roundRect = (ctx, x, y, w, h, r, fill, stroke) => {
    // FIX: Pastikan radius tidak lebih besar dari setengah lebar atau tinggi
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  };

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Decorative glow
  ctx.beginPath();
  ctx.arc(width / 2, 0, 300, 0, Math.PI * 2);
  ctx.fillStyle = statusColor;
  ctx.globalAlpha = 0.08; 
  ctx.fill();
  ctx.globalAlpha = 1.0;

  // Card utama
  const cardMargin = 35;
  const cardWidth = width - (cardMargin * 2);
  const cardHeight = height - (cardMargin * 2);
  const cardRadius = 28; // Konsisten di sini
  
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 25;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = cardBg;
  roundRect(ctx, cardMargin, cardMargin, cardWidth, cardHeight, cardRadius, true, false);
  ctx.restore();

  // --- FIX DI SINI ---
  // Strip warna status di atas card
  // Kita gambar kotak ini sedikit lebih tinggi (misal 25px) agar lengkungan bawahnya 
  // tertutup oleh konten card utama, dan radius atasnya melengkung sempurna.
  const stripHeight = 25;
  ctx.fillStyle = statusColor;
  // Kita gunakan radius yang sama dengan card agar menempel sempurna di atas
  roundRect(ctx, cardMargin, cardMargin, cardWidth, stripHeight, cardRadius, true, false);
  
  // Trick: Untuk memastikan bagian bawah strip ini lurus dan tidak melengkung
  // (karena tertutup konten), kita gambar kotak biasa kecil di bagian bawah strip ini.
  ctx.fillStyle = cardBg; // Gunakan warna card
  ctx.fillRect(cardMargin, cardMargin + 15, cardWidth, stripHeight - 15);
  // --- END FIX ---

  const cx = width / 2;
  const iconY = 120; // Disesuaikan sedikit posisinya karena strip lebih tinggi

  // Ikon Status
  ctx.beginPath();
  ctx.arc(cx, iconY, 45, 0, Math.PI * 2);
  ctx.fillStyle = `${statusColor}22`;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, iconY, 32, 0, Math.PI * 2);
  ctx.fillStyle = statusColor;
  ctx.fill();

  // Simbol ✓ / ✗
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (success) {
    ctx.moveTo(cx - 12, iconY + 2);
    ctx.lineTo(cx - 3, iconY + 11);
    ctx.lineTo(cx + 15, iconY - 9);
  } else {
    ctx.moveTo(cx - 10, iconY - 10);
    ctx.lineTo(cx + 10, iconY + 10);
    ctx.moveTo(cx + 10, iconY - 10);
    ctx.lineTo(cx - 10, iconY + 10);
  }
  ctx.stroke();

  // Header Text
  ctx.textAlign = "center";
  ctx.fillStyle = statusColor;
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(success ? "TRANSAKSI BERHASIL" : "TRANSAKSI GAGAL", cx, iconY + 75);

  ctx.fillStyle = textMain;
  ctx.font = "bold 28px sans-serif";
  let displayProduk = (produk || "-").toUpperCase();
  if (ctx.measureText(displayProduk).width > cardWidth - 80) {
    displayProduk = displayProduk.slice(0, 25) + "...";
  }
  ctx.fillText(displayProduk, cx, iconY + 115);

  ctx.fillStyle = accent;
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(`Rp ${Number(tagihan || 0).toLocaleString("id-ID")}`, cx, iconY + 170);

  // Divider Dashed
  const divY = iconY + 205;
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = dividerColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardMargin + 40, divY);
  ctx.lineTo(width - cardMargin - 40, divY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Fungsi Row
  const drawRow = (label, value, y) => {
    ctx.textAlign = "left";
    ctx.font = "18px sans-serif";
    ctx.fillStyle = textMuted;
    ctx.fillText(label, cardMargin + 45, y);

    ctx.textAlign = "right";
    ctx.font = "bold 18px sans-serif";
    ctx.fillStyle = textMain;
    
    let valText = String(value || "-");
    const maxWidth = 280; 
    
    if (ctx.measureText(valText).width > maxWidth) {
      ctx.font = "bold 14px sans-serif";
    }
    
    if (ctx.measureText(valText).width > maxWidth) {
        valText = valText.substring(0, 22) + "...";
    }
    
    ctx.fillText(valText, width - cardMargin - 45, y);
  };

  let cy = divY + 50;
  const rh = 48;

  drawRow("Tujuan", target, cy); cy += rh;
  drawRow("Penerima", name || "-", cy); cy += rh;
  drawRow("Ref ID", refId, cy); cy += rh;
  drawRow("Tanggal", dateStr, cy); cy += rh;
  
  if (sn) {
    drawRow("SN / Token", sn, cy); 
  } else {
    drawRow("Status", success ? "Sukses" : "Gagal", cy);
  }

  // Footer
  const footY = height - cardMargin - 100;
  ctx.setLineDash([]);
  ctx.strokeStyle = dividerColor;
  ctx.beginPath();
  ctx.moveTo(cardMargin + 40, footY);
  ctx.lineTo(width - cardMargin - 40, footY);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = textMain;
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(global.botName || "ELAINA", cx, footY + 40);

  ctx.fillStyle = textMuted;
  ctx.font = "15px sans-serif";
  ctx.fillText("Struk ini adalah bukti pembayaran yang sah.", cx, footY + 65);
  ctx.fillText("Terima kasih telah bertransaksi!", cx, footY + 88);

  return canvas.toBuffer("image/png");
}

/**
 * Generate landscape profit report canvas (premium style)
 * @param {object} opts
 */
export async function generateProfitReport({
  period = "Hari Ini",
  dateStr = "",
  omzet = 0,
  modal = 0,
  profit = 0,
  trxSuccess = 0,
  trxFailed = 0,
  trxPending = 0,
  topProducts = [],
}) {
  const width = 1200;
  const height = 680;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const accent = "#3b82f6";
  const purple = "#8b5cf6";
  const green = "#10b981";
  const red = "#ef4444";
  const amber = "#f59e0b";

  const fmtRp = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");

  // ── Background gradient ──
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#0f172a");
  bgGrad.addColorStop(0.4, "#1e1b4b");
  bgGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Decorative circles
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(width - 80, 60, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = purple;
  ctx.beginPath();
  ctx.arc(80, height - 40, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = green;
  ctx.beginPath();
  ctx.arc(width / 2, height, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // ── Helper ──
  const roundRect = (x, y, w, h, r) => {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const drawGlassCard = (x, y, w, h) => {
    ctx.fillStyle = "rgba(30, 41, 55, 0.55)";
    roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(100, 116, 139, 0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  // ── Header ──
  const hx = 45;
  const hy = 35;
  const iconGrad = ctx.createLinearGradient(hx, hy, hx + 30, hy + 30);
  iconGrad.addColorStop(0, accent);
  iconGrad.addColorStop(1, purple);
  ctx.fillStyle = iconGrad;
  ctx.fillRect(hx, hy + 14, 7, 16);
  ctx.fillRect(hx + 11, hy + 6, 7, 24);
  ctx.fillRect(hx + 22, hy, 7, 30);

  ctx.textAlign = "left";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("LAPORAN PROFIT", hx + 42, hy + 22);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "15px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`${period}  \u2022  ${dateStr}`, width - 45, hy + 22);

  // Gradient line
  const lineGrad = ctx.createLinearGradient(45, 0, width - 45, 0);
  lineGrad.addColorStop(0, accent);
  lineGrad.addColorStop(0.5, purple);
  lineGrad.addColorStop(1, "transparent");
  ctx.fillStyle = lineGrad;
  ctx.fillRect(45, 72, width - 90, 2);

  // ── TOP ROW: 4 Financial Cards ──
  const cardW = 255;
  const cardH = 100;
  const gap = 20;
  const topY = 95;
  const startX = (width - (cardW * 4 + gap * 3)) / 2;

  const drawFinCard = (x, y, iconColor, label, value, iconFn) => {
    drawGlassCard(x, y, cardW, cardH);
    ctx.fillStyle = iconColor;
    ctx.globalAlpha = 0.15;
    ctx.beginPath();
    ctx.arc(x + 38, y + cardH / 2, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    iconFn(x + 38, y + cardH / 2);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, x + 68, y + 38);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(value, x + 68, y + 68);
  };

  const arrowUpIcon = (cx, cy) => {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy + 7);
    ctx.lineTo(cx, cy - 7);
    ctx.lineTo(cx - 5, cy - 2);
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 5, cy - 2);
    ctx.stroke();
  };

  const arrowDownIcon = (cx, cy) => {
    ctx.strokeStyle = amber;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx, cy + 7);
    ctx.lineTo(cx - 5, cy + 2);
    ctx.moveTo(cx, cy + 7);
    ctx.lineTo(cx + 5, cy + 2);
    ctx.stroke();
  };

  const profitIcon = (cx, cy) => {
    ctx.fillStyle = profit >= 0 ? green : red;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx + 9, cy);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx - 9, cy);
    ctx.closePath();
    ctx.fill();
  };

  const percentIcon = (cx, cy) => {
    ctx.strokeStyle = purple;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 6);
    ctx.lineTo(cx + 6, cy - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 4, 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 4, cy + 4, 2, 0, Math.PI * 2);
    ctx.stroke();
  };

  const margin = omzet > 0 ? ((profit / omzet) * 100).toFixed(1) + "%" : "0%";

  drawFinCard(startX, topY, accent, "OMZET", fmtRp(omzet), arrowUpIcon);
  drawFinCard(startX + cardW + gap, topY, amber, "MODAL", fmtRp(modal), arrowDownIcon);
  drawFinCard(startX + (cardW + gap) * 2, topY, profit >= 0 ? green : red, "PROFIT BERSIH", fmtRp(profit), profitIcon);
  drawFinCard(startX + (cardW + gap) * 3, topY, purple, "MARGIN", margin, percentIcon);

  // ── BOTTOM LEFT: Transaction Status ──
  const bottomY = topY + cardH + 25;
  const leftW = 380;
  const bottomH = height - bottomY - 60;

  drawGlassCard(startX, bottomY, leftW, bottomH);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("STATUS TRANSAKSI", startX + 25, bottomY + 30);

  const circleY = bottomY + 90;
  const circleGap = 120;
  const circleStartX = startX + leftW / 2 - circleGap;

  const drawStatCircle = (cx, cy, color, count, label) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(count), cx, cy + 8);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px sans-serif";
    ctx.fillText(label, cx, cy + 52);
  };

  drawStatCircle(circleStartX, circleY, green, trxSuccess, "Sukses");
  drawStatCircle(circleStartX + circleGap, circleY, red, trxFailed, "Gagal");
  drawStatCircle(circleStartX + circleGap * 2, circleY, amber, trxPending, "Pending");

  const total = trxSuccess + trxFailed + trxPending;
  ctx.fillStyle = "#64748b";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Total: ${total} transaksi`, startX + leftW / 2, bottomY + bottomH - 20);

  // ── BOTTOM RIGHT: Top Products ──
  const rightX = startX + leftW + 20;
  const rightW = width - rightX - startX;

  drawGlassCard(rightX, bottomY, rightW, bottomH);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("PRODUK TERLARIS", rightX + 25, bottomY + 30);

  const barStartY = bottomY + 50;
  const barAreaH = bottomH - 70;
  const maxProducts = Math.min(5, topProducts.length);
  const barH = maxProducts > 0 ? Math.min(42, barAreaH / maxProducts) : 42;
  const maxBarW = rightW - 140;
  const maxVal = topProducts.length > 0 ? topProducts[0].count : 1;

  if (topProducts.length === 0) {
    ctx.fillStyle = "#64748b";
    ctx.font = "italic 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Belum ada data transaksi", rightX + rightW / 2, bottomY + bottomH / 2);
  }

  topProducts.slice(0, 5).forEach((p, i) => {
    const y = barStartY + i * barH;
    const barW = Math.max(30, (p.count / maxVal) * maxBarW);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "left";
    let pName = p.name || "-";
    if (pName.length > 30) pName = pName.substring(0, 28) + "..";
    ctx.fillText(pName, rightX + 25, y + 12);

    ctx.fillStyle = "rgba(51, 65, 85, 0.5)";
    roundRect(rightX + 25, y + 18, maxBarW, 12, 6);
    ctx.fill();

    const bGrad = ctx.createLinearGradient(rightX + 25, 0, rightX + 25 + barW, 0);
    bGrad.addColorStop(0, accent);
    bGrad.addColorStop(1, purple);
    ctx.fillStyle = bGrad;
    roundRect(rightX + 25, y + 18, barW, 12, 6);
    ctx.fill();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${p.count}x`, rightX + rightW - 25, y + 28);
  });

  // ── Footer ──
  ctx.textAlign = "center";
  ctx.fillStyle = "#475569";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(global.botName || "ELAINA", width / 2, height - 22);

  return canvas.toBuffer("image/png");
}

/**
 * Generate personalized greeting card canvas
 * @param {object} opts
 */
export async function generateGreetingCard({
  name = "User",
  greeting = "Selamat Siang",
  balance = 0,
  totalTrx = 0,
  memberSince = "",
  profilePicBuffer = null,
}) {
  const width = 800;
  const height = 500;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const themeConf = global.ppobTheme || { mode: "dark", primary: "#3b82f6" };
  const accent = themeConf.primary || "#3b82f6";
  const green = "#10b981";

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#0f172a");
  bgGrad.addColorStop(0.5, "#1e1b4b");
  bgGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Decorative circles
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(width - 100, 80, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8b5cf6";
  ctx.beginPath();
  ctx.arc(100, height - 50, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Profile picture
  const avatarSize = 100;
  const avatarX = width / 2;
  const avatarY = 110;

  // Outer ring
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarSize / 2 + 5, 0, Math.PI * 2);
  const ringGrad = ctx.createLinearGradient(
    avatarX - avatarSize / 2, avatarY,
    avatarX + avatarSize / 2, avatarY,
  );
  ringGrad.addColorStop(0, accent);
  ringGrad.addColorStop(1, "#8b5cf6");
  ctx.fillStyle = ringGrad;
  ctx.fill();

  // Avatar
  if (profilePicBuffer) {
    try {
      const avatar = await loadImage(profilePicBuffer);
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarX, avatarY, avatarSize / 2, 0, Math.PI * 2);
      ctx.clip();
      const scale = Math.max(avatarSize / avatar.width, avatarSize / avatar.height);
      const sw = avatarSize / scale;
      const sh = avatarSize / scale;
      const sx = (avatar.width - sw) / 2;
      const sy = (avatar.height - sh) / 2;
      ctx.drawImage(avatar, sx, sy, sw, sh, avatarX - avatarSize / 2, avatarY - avatarSize / 2, avatarSize, avatarSize);
      ctx.restore();
    } catch {
      // Fallback circle
      ctx.beginPath();
      ctx.arc(avatarX, avatarY, avatarSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = "#334155";
      ctx.fill();
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 36px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(name.charAt(0).toUpperCase(), avatarX, avatarY + 12);
    }
  } else {
    // Default avatar (initial letter)
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarSize / 2, 0, Math.PI * 2);
    ctx.fillStyle = "#334155";
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(name.charAt(0).toUpperCase(), avatarX, avatarY + 12);
  }

  // Greeting text
  ctx.textAlign = "center";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 32px sans-serif";
  let displayName = name.length > 18 ? name.substring(0, 16) + ".." : name;
  ctx.fillText(`${greeting}, ${displayName}!`, width / 2, avatarY + 80);

  // Sub text
  ctx.fillStyle = "#94a3b8";
  ctx.font = "16px sans-serif";
  ctx.fillText("Berikut ringkasan akun Anda hari ini", width / 2, avatarY + 110);

  // Stats row
  const statsY = avatarY + 155;
  const cardW = 200;
  const cardH = 80;
  const gap = 25;
  const startX = (width - (cardW * 3 + gap * 2)) / 2;

  const drawStatCard = (x, y, iconDraw, label, value) => {
    // Card bg
    ctx.fillStyle = "rgba(30, 41, 55, 0.6)";
    ctx.beginPath();
    ctx.moveTo(x + 12, y);
    ctx.lineTo(x + cardW - 12, y);
    ctx.quadraticCurveTo(x + cardW, y, x + cardW, y + 12);
    ctx.lineTo(x + cardW, y + cardH - 12);
    ctx.quadraticCurveTo(x + cardW, y + cardH, x + cardW - 12, y + cardH);
    ctx.lineTo(x + 12, y + cardH);
    ctx.quadraticCurveTo(x, y + cardH, x, y + cardH - 12);
    ctx.lineTo(x, y + 12);
    ctx.quadraticCurveTo(x, y, x + 12, y);
    ctx.closePath();
    ctx.fill();

    // Border
    ctx.strokeStyle = "rgba(75, 85, 99, 0.3)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Icon
    iconDraw(x + 20, y + cardH / 2);

    // Label
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, x + 42, y + 30);

    // Value
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(value, x + 42, y + 55);
  };

  // Wallet icon draw
  const walletIcon = (x, y) => {
    ctx.fillStyle = green;
    ctx.fillRect(x - 8, y - 8, 16, 4);
    ctx.fillRect(x - 8, y - 2, 16, 10);
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(x + 5, y + 3, 2, 0, Math.PI * 2);
    ctx.fill();
  };

  // Box icon draw
  const boxIcon = (x, y) => {
    ctx.fillStyle = accent;
    ctx.fillRect(x - 8, y - 8, 16, 16);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 2);
    ctx.lineTo(x + 8, y - 2);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
  };

  // Star icon draw
  const starIcon = (x, y) => {
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    const spikes = 5;
    const outerR = 9;
    const innerR = 4;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (Math.PI / spikes) * i - Math.PI / 2;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  const fmtRp = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID");

  drawStatCard(startX, statsY, walletIcon, "SALDO", fmtRp(balance));
  drawStatCard(startX + cardW + gap, statsY, boxIcon, "TRANSAKSI", `${totalTrx}x`);
  drawStatCard(startX + (cardW + gap) * 2, statsY, starIcon, "MEMBER SEJAK", memberSince || "-");

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(global.botName || "ELAINA", width / 2, height - 30);

  return canvas.toBuffer("image/png");
}

export async function generateSuccessImage({ name, product, refId }) {
  const width = 500;
  const height = 500;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const themeConf = global.ppobTheme || { mode: "dark", primary: "#3b82f6" };
  const isDark = themeConf.mode !== "dark";

  const bg = isDark ? "#ffffff" : "#0f172a";
  const cardBg = isDark ? "#f0fdf4" : "#1e293b";
  const textMain = isDark ? "#166534" : "#f8fafc";
  const textMuted = isDark ? "#15803d" : "#94a3b8";
  const accent = "#22c55e";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = cardBg;
  const r = 24;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(width - r, 0);
  ctx.quadraticCurveTo(width, 0, width, r);
  ctx.lineTo(width, height - r);
  ctx.quadraticCurveTo(width, height, width - r, height);
  ctx.lineTo(r, height);
  ctx.quadraticCurveTo(0, height, 0, height - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(width / 2, 110, 50, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 48px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✓", width / 2, 130);

  ctx.fillStyle = textMain;
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("PEMBELIAN BERHASIL", width / 2, 210);

  ctx.fillStyle = textMuted;
  ctx.font = "18px sans-serif";
  ctx.fillText("Terima kasih telah membeli", width / 2, 260);

  ctx.fillStyle = textMain;
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(product, width / 2, 300);

  ctx.fillStyle = textMuted;
  ctx.font = "16px sans-serif";
  ctx.fillText("Ref: " + refId, width / 2, 340);

  ctx.fillStyle = textMain;
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("Nama: " + name, width / 2, 390);

  ctx.fillStyle = textMuted;
  ctx.font = "14px sans-serif";
  ctx.fillText(global.botName || "ELAINA", width / 2, 450);

  return canvas.toBuffer("image/png");
}