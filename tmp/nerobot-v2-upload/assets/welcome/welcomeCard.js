const { createCanvas, loadImage } = require('canvas');

async function generateWelcomeCard({ username, guildName, avatar, guildIcon, background, memberCount, type = 'welcome', style = {} }) {
    const width = 1024;
    const height = 450;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    const colors = {
        overlayMain: style.overlayMain || '#1A1C20',
        overlayBorder: style.overlayBorder || '#2b2d31',
        bandColor: style.bandColor || '#111214',
        textWelcome: style.textWelcome || '#ffffff',
        textUsername: style.textUsername || '#ffffff',
        textMemberCount: style.textMemberCount || '#ffffff',
        textGuildName: style.textGuildName || '#ffffff',
        borderGuildIconOuter: style.borderGuildIconOuter || '#111214'
    };

    let mainTitle = 'WELCOME TO';
    let subText = `- ${memberCount}TH MEMBER !`;

    if (type.toLowerCase() === 'goodbye') {
        mainTitle = 'GOODBYE';
        subText = `- LEFT THE SERVER !`;
    } else if (type.toLowerCase() === 'ban') {
        mainTitle = 'BANNED FROM';
        subText = `- RULE BREAKER !`;
    } else if (type.toLowerCase() === 'nitro') {
        mainTitle = 'SERVER BOOST';
        subText = `- ${memberCount} BOOSTS !`;
    }

    const proxyUrl = (url) => `https://wsrv.nl/?url=${encodeURIComponent(url)}`;

    const [bgImg, avatarImg, iconImg] = await Promise.all([
        loadImage(proxyUrl(background)),
        loadImage(proxyUrl(avatar)),
        loadImage(proxyUrl(guildIcon))
    ]);

    ctx.drawImage(bgImg, 0, 0, width, height);

    ctx.fillStyle = colors.overlayMain;
    ctx.beginPath();
    ctx.moveTo(730, 0);
    ctx.lineTo(1024, 0);
    ctx.lineTo(1024, 450);
    ctx.lineTo(0, 450);
    ctx.lineTo(0, 340);
    ctx.lineTo(320, 340);
    ctx.lineTo(360, 410);
    ctx.lineTo(440, 410);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = colors.overlayBorder;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(730, 0);
    ctx.lineTo(440, 410);
    ctx.lineTo(360, 410);
    ctx.lineTo(320, 340);
    ctx.lineTo(0, 340);
    ctx.stroke();

    ctx.fillStyle = colors.bandColor;
    ctx.beginPath();
    ctx.moveTo(730, 0);
    ctx.lineTo(950, 0);
    ctx.lineTo(660, 410);
    ctx.lineTo(440, 410);
    ctx.closePath();
    ctx.fill();

    const avatarRadius = 125;
    const avatarX = 190;
    const avatarY = 175;

    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatarImg, avatarX - avatarRadius, avatarY - avatarRadius, avatarRadius * 2, avatarRadius * 2);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.stroke();

    const guildRadius = 75;
    const guildX = 900;
    const guildY = 250;

    ctx.beginPath();
    ctx.arc(guildX, guildY, guildRadius + 10, 0, Math.PI * 2);
    ctx.fillStyle = colors.borderGuildIconOuter;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(guildX, guildY, guildRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(iconImg, guildX - guildRadius, guildY - guildRadius, guildRadius * 2, guildRadius * 2);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(guildX, guildY, guildRadius, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.save();
    ctx.translate(695, 205);
    const angle = Math.atan2(-410, 290);
    ctx.rotate(angle);

    ctx.font = '900 48px "Arial Black", Impact, sans-serif';
    ctx.fillStyle = colors.textWelcome;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mainTitle, 0, 0);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    function getScaledFont(text, fontFace, maxFontSize, maxWidth) {
        let fontSize = maxFontSize;
        ctx.font = `900 ${fontSize}px ${fontFace}`;
        while (ctx.measureText(text).width > maxWidth && fontSize > 15) {
            fontSize -= 2;
            ctx.font = `900 ${fontSize}px ${fontFace}`;
        }
        return ctx.font;
    }

    const usernameText = username.toUpperCase();
    ctx.font = getScaledFont(usernameText, '"Arial Black", Impact, sans-serif', 60, 280);
    ctx.fillStyle = colors.textUsername;
    ctx.fillText(usernameText, 15, 395);

    ctx.beginPath();
    ctx.moveTo(10, 415);
    ctx.lineTo(290, 415);
    ctx.lineTo(315, 445);
    ctx.lineTo(370, 445);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = 'bold 24px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = colors.textMemberCount;
    ctx.fillText(subText, 10, 440);

    const guildNameText = guildName.toUpperCase();
    ctx.font = getScaledFont(guildNameText, '"Arial Black", Impact, sans-serif', 45, 280);
    ctx.fillStyle = colors.textGuildName;
    ctx.textAlign = 'right';
    ctx.fillText(guildNameText, 1000, 395);

    const infoX = 970;
    const infoY = 60;
    ctx.beginPath();
    ctx.arc(infoX, infoY, 25, 0, Math.PI * 2);
    ctx.fillStyle = colors.bandColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(infoX, infoY, 25, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = 'bold 28px Arial';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('i', infoX, infoY);

    return canvas.toBuffer('image/jpeg', { quality: 0.95 });
}

module.exports = generateWelcomeCard;
