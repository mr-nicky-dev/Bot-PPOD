
export default class QrisHelper {
        static async decodeQrFromUrl(imageUrl) {
        try {
            
            const imgRes = await fetch(imageUrl, {
                headers: { 'User-Agent': 'okhttp/5.3.2' }
            });

            if (!imgRes.ok) return false;

            const buffer = await imgRes.arrayBuffer();
            const blob = new Blob([buffer], { type: 'image/png' });

            
            const formData = new FormData();
            formData.append('file', blob, 'qris.png');

            const goQrRes = await fetch('https://api.qrserver.com/v1/read-qr-code/', {
                method: 'POST',
                body: formData
            });

            if (!goQrRes.ok) return false;

            const data = await goQrRes.json();

            
            if (Array.isArray(data) && data[0]?.symbol?.[0]?.error === null) {
                return data[0].symbol[0].data.trim();
            }

            return false;
        } catch (e) {
            console.error('[QrisHelper Error]', e);
            return false;
        }
    }

        static generateDynamic(qrisString, nominal) {
        
        let payload = qrisString.slice(0, -4);
        if (payload.slice(-4) === '6304') {
            payload = payload.slice(0, -4);
        }

        
        payload = payload.replace('010211', '010212');

        
        const nominalStr = parseInt(nominal).toString();
        const tag54 = '54' + nominalStr.length.toString().padStart(2, '0') + nominalStr;

        
        const pos58 = payload.indexOf('5802');
        if (pos58 !== -1) {
            payload = payload.slice(0, pos58) + tag54 + payload.slice(pos58);
        } else {
            payload += tag54;
        }

        
        payload += '6304';
        const crc = QrisHelper.crc16CCITT(payload);

        return payload + crc.toUpperCase();
    }

        static crc16CCITT(data) {
        let crc = 0xFFFF;
        const polynomial = 0x1021;

        for (let i = 0; i < data.length; i++) {
            crc ^= (data.charCodeAt(i) << 8);
            for (let j = 0; j < 8; j++) {
                if ((crc & 0x8000) !== 0) {
                    crc = ((crc << 1) ^ polynomial) & 0xFFFF;
                } else {
                    crc = (crc << 1) & 0xFFFF;
                }
            }
        }

        return crc.toString(16).padStart(4, '0').toUpperCase();
    }
}
