module.exports = {
  token: 'MTU0NDM0NjA1MjUxNjEyNjc0MA.G7TmT-.Q-kzSOULobQXlrwbVUsJCoepCpeGnk4k4ub0MA',
  clientId: '1544346052516126740',
  clientSecret: 'UTiwzwF8IzdJtPwUZlyAdLDqg66tSD1j',
  redirectUri: process.env.DISCORD_REDIRECT_URI || 'http://localhost:3000/auth/discord/callback',
  ownerId: '1475873056613204179',
  guildId: '1514558105776689252',
  inviteLink: 'https://discord.gg/e8DApnaTr',
  prefix: '!',
  botVersion: '1.0',

  ownerLink: '',
  donateLink: 'https://sociabuzz.com/didinpedia',

  bot: {
    name: 'ɴᴇʀᴏ ʙᴏᴛ',
    color: 0x5865f2,
    thumbnail: '',
    status: 'menu | Nero Bot',

    btnMenuEmoji: '1556497022796697690',
    btnDonateEmoji: '1556515558222995506',
    btnOwnerEmoji: '1556514831966670879',
  },

  cooldown: 3,

  categoryEmojis: {
    general: '🏠',
    info: 'ℹ️',
    fun: '🎮',
    utility: '🛠️',
    moderation: '🛡️',
    owner: '👑',
  },

  penjaga: {
    thumbnail: 'voice.png',
    emojis: {
      name: '1556584893536927834',
      status: '1556584942933246043',
      lock: '1556584966593183815',
      unlock: '1556584988995092550',
      kick: '1556585011199737931',
      ban: '1556585070297485323',
      unban: '1556584942933246043',
    },
  },

  welcome: {
    channelId: '1515055993367822426',
    backgroundUrl: 'https://i.ibb.co/4YBNyvP/images-76.jpg',
    colors: {
      overlayMain: '#1A1C20',
      overlayBorder: '#2b2d31',
      bandColor: '#111214',
      textWelcome: '#ffffff',
      textUsername: '#ffffff',
      textMemberCount: '#ffffff',
      textGuildName: '#ffffff',
      borderGuildIconOuter: '#111214',
    },

    message: `ᴡᴇʟᴄᴏᴍᴇ {user} ʏᴀᴀ! 🫶🏻\n\nᴊᴀɴɢᴀɴ ʟᴜᴘᴀ ʏᴜᴋ sᴀʟɪɴɢ sᴀᴘᴀ ᴅᴀɴ ᴋᴇɴᴀʟᴀɴ ᴅᴇɴɢᴀɴ ᴍᴇᴍʙᴇʀ ʟᴀɪɴɴʏᴀ!\nsᴇᴍᴏɢᴀ ʙᴇᴛᴀʜ ᴅᴀɴ sᴇʀᴜ-sᴇʀᴜᴀɴ ʙᴀʀᴇɴɢ ᴋɪᴛᴀ ♡`
  },

  api: {
    baseUrl: 'https://api.beraknew.web.id',
    apiKey: 'zar_7e654634ac8c43f6aa655045dddd4774'
  },
  nexxoApi: {
    baseUrl: 'https://api.nexxo.web.id',
    apiKey: 'didinalok',
    endpoints: {
      bratanime: '/api/maker/bratanime',
      editimage: '/api/ai/editimage',
      logo: '/api/ai/logo',
      remini: '/api/ai/remini',
      web2apk: '/api/tools/web2apk',
      web2zip: '/api/tools/web2zip',
      spotifyplay: '/api/dl/spotifyplay',
      yt: '/api/dl/yt',
      searchSoundcloud: '/api/search/soundcloud',
      dlSoundcloud: '/api/dl/soundcloud'
    }
  },
  fukuApi: {
    baseUrl: 'https://fuku.eu.cc',
    apiKey: 'fukuxyz_403cdb'
  },

  removeBg: {
    baseUrl: 'https://api.remove.bg/v1.0/removebg',
    apiKey: 'gqsUJpyFYBKLY4iKHjakkxPx'
  },

  tiktok: {
    emojis: {
      download: '1556852573494050908',
      audio: '1556853330842755093',
      like: '❤️',
      comment: '💬',
      share: '🔁',
      views: '👁️'
    }
  },

  brat: {
    backgroundColor: '#ffffff',
    textColor: '#000000',
  },

  games: {
    tebakgambar: 'https://api.siputzx.my.id/api/games/tebakgambar',
    emojis: {
      jawab: '1557064143679393863',
      clue: '1557064167809359942',
      nyerah: '1557064194850029718'
    },
    suit: {
      emojis: {
        batu: '1557074673680916560',
        gunting: '1557074633826766958',
        kertas: '1557074654672330762'
      }
    }
  },

  akinator: {
    emojis: {
      karakter: '👤',
      hewan: '🐾',
      benda: '📦',
      ya: '1557223886192640080',
      tidak: '❌',
      tidaktahu: '🤷',
      mungkin: '🤔',
      mungkintidak: '🤨',
      kembali: '🔙',
      stop: '🛑'
    }
  },

  canvas: {
    tolol: 'https://api.siputzx.my.id/api/canvas/sertifikat-tolol'
  },
  gomerch: {
    baseUrl: 'https://pgeh.dcxcomunity.my.id',
    accessToken: 'eyJhbGciOiJkaXIiLCJjdHkiOiJKV1QiLCJlbmMiOiJBMTI4R0NNIiwidHlwIjoiSldUIiwiemlwIjoiREVGIn0..r1tL59flCxWgsDLd.JZBm7n3f9pARX0_Mv0nWSmijnIx8A15DzUIcBnJRMkbnf9JxxOb0vEDQyRmZZkm8ZnvPswzRsfy6r_r-BF1ZnVFH7FeqipE0uGGpuzWB6JR85rVLVSANYjbyuQLXfOHbfzY7ZCh3xUAOvk9nfOMN4gdMDV-XO2jA17KocCeB29x6AgY-L6KAjbIWQjRCDpg-lLVAYSYmN6NzXh6V-2EW9LpKeJCWNb3dGXbXGo36ovPmMC972LUf2Yqv3rbCFW9uucQduMHNI16h0o1diH53ZgX3N2mlJNv0AXbiI9xHR-w6fqluebfHfDPj6TNFM0UCmeEUGl84MEv52IgL2RrdFKn37m_8VMlHCObUSyeO3DayC5DKoJoWOMivyO1AUg8yj646s-eYa-gjeAIwgP9rTBUOX1XukEXlFX8IHAk34K8fCUYjdvxnktFPVjz2BXIbM8qAhoagTQyCsp_JQK6J6YvjZ_ap4qMA79EVSiLsOg_2-Oex6F5Eczejb8FTY2NUbn-02TQKHy0rMMhJg4S-pVLvotwqg7oPFhFHkBNMO5PyPGbTQN1QmoHHrNd7uiZo4O02zmD6Xf-njQZK7l9_MUHqiWIG_FpRd1IGMMQsUNaQegg6t2D4FPJJbw0QBkpr8uZpqFirnQF2ZCaZwVFGkTUuK1_wi2lOPaAFAXzWmfRa5ZqPepATUYzaWy_oE3ZXaBrKn7rOlKM3YN8RH3Y4cOOXq21noHoF8qLBJgutrTFi2LP9Ej7HctYa7VmdPpVb3a4zGU-OXkH-gwp8leOukwVLWIMi4gyVAD7EDf7a5Z3tluo9qf5EWodEyc6L-5-ablJV4I0P-fNgOu3uEJXktegCfSH4EBze9Kbwm-GBgFqi-m5qn3B7zPdcRkjfm6Q2uxzjnI3OiSJdZl6vnMXVUXUquihfyjNlWNuCI2EVMnp-nSZGrry9AutkV38aD8JiT7QDGs4Df1lAt5oXbbUSxGhdHFcyVJn8pkBfAM2Jatq7fYjphgxK91S6ev0TfrBQVC8v3BrmgI4UhYPb3HS8_Be5Cej1CGIoQ__jSQo0I2WwR-wMU8-Lawelz_Nxg-sMb7YLwcAyAkOqVzWjPzgOVc1c-nthhSJ6xfvG3Tr0EY0uDB76lSmZtFI5hobLn-el_bhNpp2cy3J4CkIcivnsns4CaWXldE7YqqqsqIpNkrBAGIDrF9qP_DskGV5OuC7bdNckt3dZTteFQimju2avnyrPeR8AsgM-hnlM6uXPu0zep2nGs8zLlyOY4gA7Tvo41nMekV6-oxvWrj915zK0dA0Q_W901T6oEW1KKJO2wvNe2PcYDg_MI8i1m0ARYCcTGwAIo_w548btUSFQjWa_E-iWOZAqBwY-bfB9ey3JbNjR9R7xKAViTNQZawjqP09t-2bZpRiQFeFLdq9aIv_-maBAK85bshXNBSynE9a91t2E6Oovz4OIzlx7v3vKpQ2aTC48xKkVyzRTPacMcGWbPrxxwSnL9Zg20YQgYFdbCY7gbtssIG9xKGYfyv37ufYPDCxJSrV83EaQ9s3s38eXkvMAsTnb_3KBPrRQve6eCayfpiXkA0g5mTTicOeZ4vCBgily4Ua-3lEjqB-Vwxu-hLezcdTAPUco7evWe0VeaSoSsV8hXP_2F34zzLJ6rnW8YdpKr9tKmHyrbK5vqwTlsATN19Rr6waB4Zbew_T17DzAkLs-9kacmnjXak4eeDSBfQshu4eMxBgN9-sc1EeVftzfffJGYSBd5g-5UJ1KxSv6Q2eV8DOeYYJ629HLJxNAXCSHptfaSin41rjrcknmtzIjlPAuFzY3ju0_NXFINMvCqm4HyxC0wQDMVlfh_VsHpSCevJofe7SkkscnMQncV346sNaC1buuE6JGZdJZxpfbajWioaMseWtQSngJW9BP3eXVjqWX_aLe7KCQJWhiIfYmfo-nMd0PYIGbM7Fp1q_1K2gXYm75_JYMWM0S2LUJ5lUmPqgDztETnMlCkjEdS_q1LY-UbjyAiI1UQtuOqrBKt0fJDkIpwqAlKkKw26DvylbvkIgXhiFtHys7J_UQ7wlWFq3Mq5jKywMpP79tGGjFy77bYPTfX9vHRItfOs0vqBotrwkRazCqiVM6XDXGLr0rodSb.fYtNiX4FCuZH8oOWPaTzcg',
    refreshToken: 'eyJhbGciOiJkaXIiLCJjdHkiOiJKV1QiLCJlbmMiOiJBMTI4R0NNIiwidHlwIjoiSldUIiwiemlwIjoiREVGIn0..x2m4zOXEDzxRCxnm.7fqaHu0diC-gYcBu1AyeCteEuNdX5WZgrxpiqcLexv0gNj29Ou9r2WEB94uK3rbc6UheXDw9RbDAw-s3ifQvhmXywwOWyyNGcqh8xxKpcujVvu43EBBcsiAKpBBzbEmY7ZElA1rN2DDxEek9d1BiYUyfwvnBjyrq_S985PJZGXUQ7CPVL500TxYCCnoNdx8yvGldNWhvC1bM77FKjKCQgZWUKARdwagPZ_AC8NuQEwXdUa-wMGvPbqhweXewU1xNVUH9Ee3s25EwQi5mE3sB3E1m8g5IIfxx_hUcVVXhBVjYjLw_BJEJBgnkyUPI8b6a7h9L4cvLOhkX-sFvwNduzb-CuFJ1f3fTrLBDBfNwUqkivv6Kwszp5J-l25GPbxswx8EOkQrdrVPvmt2vjlMsAVfclZ3Cbne2uOtyh0E8kS1v4EY2KC1amm_nTaUOWuZvkQQ5hwyel44_RduoU6cFPzhfHTIcxFUkzv1e4y4SSBuWm-ehmfokCcF3dSxdnlaMk2wHmn2YDzm-WtMTKmBxjO7Lo59c81kDXrwiLSx8jeVtc_JGuqi685jfNQnpjUgAvhIjGQLBhyyveeaCR3lxV4YtpwscZVJTz7-AiUglAbv0wVyRLiWZ.qgwfhYq5uZpmhHzzNid57A',
    staticQr: '00020101021126610014COM.GO-JEK.WWW01189360091439665073360210G9665073360303UMI51440014ID.CO.QRIS.WWW0215ID10243301386850303UMI5204504553033605802ID5911DIDIN PEDIA6006SAMBAS61057945362070703A0163040C6E',
    timeoutMins: 10,
    emojis: {
      bayar: '1557223816625922190',
      gratis: '1557223855758516244',
      close: '1557064194850029718',
      check: '1557074654672330762',
      report: '1557223917934878740',
      owner: '1556497022796697690',
      setujui: '1557223886192640080',
      tolak: '1557064194850029718'
    }
  },

  anonymous: {
    guildId: '1514558105776689252',
    inviteLink: 'https://discord.gg/e8DApnaTr',
    minPay: 1000,
    emojis: {
      mulai: '1558398490042834944',
      next: '1558395860822396933',
      stop: '1558395905105862746',
      report: '1558395886210523186',
      bayar: '1557223816625922190',
      gratis: '1557223855758516244'
    },
    messages: {
      onlyDm: 'command ini hanya bisa digunakan di dm (pribadi) bot.',
      alreadyInMatch: 'kamu sedang dalam obrolan! gunakan !stop untuk berhenti.',
      alreadyWaiting: 'kamu sedang mencari partner. mohon tunggu...',
      matchFound: '🎉 partner ditemukan! silahkan sapa partner kamu.',
      searching: '🔍 sedang mencari partner... mohon tunggu.',
      stopWaiting: 'berhenti mencari partner.',
      notInMatch: 'kamu tidak sedang dalam obrolan.',
      partnerStopped: '🛑 partner telah mengakhiri obrolan. ketik !start untuk mencari partner baru.',
      stopped: '🛑 obrolan diakhiri. ketik !start untuk mencari partner baru.',
      reportSuccess: 'laporan terkirim ke owner dan obrolan diakhiri.',
      sendFailed: '⚠️ tidak dapat mengirim pesan ke partner. obrolan diakhiri.',
      welcomeTitle: 'selamat datang di anonymous chat!',
      welcomeDesc: 'temukan teman ngobrol baru secara acak dan rahasia.\n\n⚠️ **peraturan & peringatan:**\n- dilarang mengirim konten 18+ / mesum.\n- dilarang bersikap rasis, kasar, atau toxic.\n- dilarang spam pesan.\n\njika melanggar, kamu akan di-ban permanen dari bot!\n\nklik **mulai** untuk mencari partner.'
    }
  }
};
