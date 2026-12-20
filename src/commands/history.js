/**
 * @file src/commands/history.js
 * @command history
 * @category PPOB
 * @description View transaction history and details
 * @aliases riwayat, detail
 * @note Perubahan command: uji dengan node --check dan simulasi .{name} lewat MCP/bot aktif.
 */
require("../../settings");
const { texted, formatNumber, jsonFormat, parseMessage } = require("../lib/helper");

module.exports = {
  name: "history",
  aliases: ["riwayat", "detail"],
  category: "PPOB",
  description: "View transaction history and details",

  async execute({ sock, m, args }) {
    try {
      const prefix = global.prefix;
      const parsed = parseMessage(m.text);
      const usedCommand = parsed ? parsed.command : "history";

      if (["history", "riwayat"].includes(usedCommand)) {
        const page = parseInt(args[0]) || 1;
        const data = global.db.transaction.filter((t) => t.jid === m.sender);
        if (data.length === 0) {
          return sock.sendMessage(m.from, { text: texted("bold", "Belum ada riwayat transaksi.") }, { quoted: m });
        }

        data.sort((a, b) => b.created_at - a.created_at);

        const limit = 10;
        const totalPage = Math.ceil(data.length / limit);

        if (page > totalPage || page < 1) {
          return sock.sendMessage(m.from, { text: texted("bold", "Halaman tidak ditemukan.") }, { quoted: m });
        }

        const paginated = data.slice((page - 1) * limit, page * limit);
        const rows = paginated.map((item) => ({
          title: item.nama_produk,
          description: `[${item.status.toUpperCase()}] ${item.tujuan} - Rp${formatNumber(item.harga_jual)}`,
          id: `${prefix}detail ${item.ref_id}`,
        }));

        if (page < totalPage) {
          rows.push({
            title: "Halaman Selanjutnya",
            description: `Ke halaman ${page + 1}`,
            id: `${prefix}history ${page + 1}`,
          });
        }
        if (page > 1) {
          rows.push({
            title: "Halaman Sebelumnya",
            description: `Ke halaman ${page - 1}`,
            id: `${prefix}history ${page - 1}`,
          });
        }

        const buttons = [
          {
            name: "single_select",
            buttonParamsJson: JSON.stringify({
              title: "Riwayat",
              sections: [
                {
                  title: `Halaman ${page} dari ${totalPage}`,
                  rows,
                },
              ],
            }),
          },
        ];

        return await sock.sendMessage(m.from, {
          interactiveMessage: {
            title: `Terdapat total *${data.length}* transaksi.\nSilakan pilih transaksi di bawah untuk melihat detail.`,
            footer: global.footer,
            buttons,
          },
        }, { quoted: m });
      }

      if (usedCommand === "detail") {
        const refId = args[0];
        if (!refId) {
          return sock.sendMessage(m.from, {
            text: texted("bold", "Masukkan Ref ID") + "\n" + texted("italic", `Contoh: ${prefix}detail ORD1234`),
          }, { quoted: m });
        }

        const trx = global.db.transaction.find(
          (t) => t.ref_id === refId && t.jid === m.sender,
        );
        if (!trx) {
          return sock.sendMessage(m.from, { text: texted("bold", "Transaksi tidak ditemukan!") }, { quoted: m });
        }

        const dateStr = new Intl.DateTimeFormat("id-ID", {
          dateStyle: "full",
          timeStyle: "short",
        }).format(new Date(trx.created_at));

        let msg = `乂  *D E T A I L   T R A N S A K S I*\n\n`;
        msg += `◦ *Ref ID* : ${trx.ref_id}\n`;
        msg += `◦ *Produk* : ${trx.nama_produk}\n`;
        msg += `◦ *Target* : ${trx.tujuan}\n`;
        msg += `◦ *Harga* : Rp${formatNumber(trx.harga_jual)}\n`;
        msg += `◦ *Status* : ${trx.status.toUpperCase()}\n`;
        msg += `◦ *SN* : ${trx.sn || "-"}\n`;
        msg += `◦ *Tanggal* : ${dateStr}\n`;

        return sock.sendMessage(m.from, { text: msg }, { quoted: m });
      }
    } catch (error) {
      sock.sendMessage(m.from, { text: jsonFormat(error) }, { quoted: m });
    }
  },
};
