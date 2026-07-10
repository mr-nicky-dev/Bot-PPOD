export const run = {
   usage: ['saldo'],
   category: 'user info',
   async: async (m, {
      client,
      users,
      Utils
   }) => {
      let txt = `乂  *D O M P E T   A K U N*\n\n`
      txt += `◦ *Nama* : ${users.name || m.pushName}\n`
      txt += `◦ *Sisa Saldo* : Rp${Number(users.balance).toLocaleString('id-ID')}\n`

      if (users.deposit !== null) {
          const sisaWaktuMin = Math.ceil((users.deposit.expired_at - Date.now()) / 60000)
          txt += `\n⚠️ _Anda memiliki tagihan deposit berjalan sebesar_ *Rp${Number(users.deposit.total).toLocaleString('id-ID')}* _(Kadaluarsa dalam ${sisaWaktuMin} menit)._\n`
      }

      txt += `\n> ${global.footer || ''}`

      client.reply(m.chat, txt, m)
   },
   error: false
}
