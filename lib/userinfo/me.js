export const run = {
   usage: ['me'],
   category: 'user info',
   async: async (m, {
      client,
      blockList,
      Config,
      Utils
   }) => {
      let user = global.db.users.find(v => v.jid == m.sender)
      const avatar = await client.profilePicture(m.sender)
      let blocked = blockList.includes(m.sender) ? true : false
      let now = new Date() * 1
      let lastseen = (user.lastseen == 0) ? 'Never' : Utils.toDate(now - user.lastseen)
      let usebot = (user.usebot == 0) ? 'Never' : Utils.toDate(now - user.usebot)
      let caption = `乂  *U S E R - P R O F I L E*\n\n`
      caption += `	◦  *Name* : ${m.pushName}\n`
      caption += `	◦  *Limit* : ${Utils.formatNumber(user.limit)}\n`
      caption += `	◦  *Hitstat* : ${Utils.formatNumber(user.hit)}\n`
      caption += `	◦  *Saldo* : ${Utils.formatNumber(user.balance)}\n`
      caption += `	◦  *Warning* : ${((m.isGroup) ? (typeof global.db.groups.find(v => v.jid == m.chat).member[m.sender] != 'undefined' ? global.db.groups.find(v => v.jid == m.chat).member[m.sender].warning : 0) + ' / 5' : user.warning + ' / 5')}\n\n`
      caption += `乂  *U S E R - S T A T U S*\n\n`
      caption += `	◦  *Blocked* : ${(blocked ? '√' : '×')}\n`
      caption += `	◦  *Banned* : ${(user.ban_temporary > 0 && (Date.now() - user.ban_temporary < Config.timeout))
         ? Utils.toTime((user.ban_temporary + Config.timeout) - Date.now()) + ' (' + (Config.timeout / 60000) + ' min)'
         : user.banned ? '√' : '×'}\n`
      caption += `	◦  *Use In Private* : ${(global.db.chats.map(v => v.jid).includes(m.sender) ? '√' : '×')}\n`
      caption += `	◦  *Premium* : ${(user.premium ? '√' : '×')}\n`
      caption += `	◦  *Expired* : ${user.expired == 0 ? '-' : Utils.timeReverse(user.expired - new Date() * 1)}\n\n`
      caption += global.footer
      client.sendMessageModify(m.chat, caption, m, {
         title: global.header,
         largeThumb: true,
         type: 'preview-link',
         ratio: 'landscape',
         thumbnail: avatar,
         url: "https://hirangga.my.id"
      })
   },
   error: false
}