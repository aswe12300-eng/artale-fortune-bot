const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ModalBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle
} = require("discord.js");

const { google } = require("googleapis");

const REGISTER_ROLE_ID = "1487394336462209144";
const REGISTER_CHANNEL_ID = "1487061918182015096";
const REGISTER_LOG_CHANNEL_ID = "1529519154439258334";

// V4.4: explicit guild staff roles (independent of Discord Administrator).
const CHARACTER_STAFF_ROLE_IDS = new Set([
  "1487145239922606123", // ㄅㄇ本人
  "1487011622798102660"  // ㄅㄇ幹部
]);
function hasCharacterStaffAccess(guild, member, userId) {
  return Boolean(guild && userId && (guild.ownerId === userId ||
    member?.permissions?.has('Administrator') ||
    [...CHARACTER_STAFF_ROLE_IDS].some(id => member?.roles?.cache?.has(id))));
}

const MILESTONE_CHANNEL_ID = "1487061918182015096";
const MILESTONE_LEVELS = [120,150,170,180,190,200];

function milestoneCrossings(previous, next, recorded = 0) {
  return MILESTONE_LEVELS.filter(n => n > Math.max(previous, recorded) && n <= next);
}

async function sendMilestone(interaction, job, previous, next, crossed, target) {
  if (!crossed.length) return;
  try {
    const channel = await interaction.guild.channels.fetch(MILESTONE_CHANNEL_ID);
    if (!channel?.isTextBased() || typeof channel.send !== "function") throw new Error("祝賀頻道不可發送");
    const embed = new EmbedBuilder().setColor("#F1C40F").setTitle("🎉 公會升級喜報 🎉")
      .setDescription(`恭喜 <@${interaction.user.id}> 達成新的等級里程碑！\n\n**🏆 Lv.${next} ${job}｜${target === "main" ? "主號" : "小號"}**`)
      .addFields({name:"升級前",value:`${previous} 等`,inline:true},{name:"升級後",value:`${next} 等`,inline:true},{name:"達成里程碑",value:crossed.map(n=>`${n} 等`).join("、")})
      .setFooter({text:"🍁 EtheReal｜等級成就系統"}).setTimestamp();
    await channel.send({content:`🎉 <@${interaction.user.id}>`,embeds:[embed],allowedMentions:{users:[interaction.user.id]}});
  } catch (error) { console.error("里程碑祝賀發送失敗（紀錄已保留）",error); }
}

const CHARACTER_SHEET_NAME = "角色登記";

const JOBS = [
  "英雄",
  "聖騎士",
  "黑騎士",
  "冰雷",
  "火毒",
  "主教",
  "箭神",
  "神射手",
  "夜使者",
  "暗影神偷",
  "拳霸",
  "槍神",
  "聖劍士", "烈焰", "破風", "暗夜", "閃雷"
];

function createSheetsClient() {
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(
    /\\n/g,
    "\n"
  );

  const auth = new google.auth.JWT(
    process.env.GOOGLE_CLIENT_EMAIL,
    null,
    privateKey,
    ["https://www.googleapis.com/auth/spreadsheets"]
  );

  return google.sheets({
    version: "v4",
    auth
  });
}

function createRegisterButtonRow() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("character_register_start")
      .setLabel("登記角色")
      .setEmoji("📝")
      .setStyle(ButtonStyle.Primary)
  );
}

function createRegisterPanel(member) {
  const embed = new EmbedBuilder()
    .setColor("#9B59FF")
    .setTitle("🍁 新公會成員加入")
    .setDescription(
      `大家熱烈歡迎 ${member} 成為 **EtheReal** 的ㄅㄇ手下！✨\n\n` +

      `新夥伴請務必完成以下動作：\n\n` +

      `**1️⃣ 📝 完成角色登記**\n\n` +

      `請點擊下方的 **【📝 登記角色】** 按鈕，完成角色資料登記。\n\n` +

      `完成後，Bot 將會：\n` +
      `✅ 建立角色資料\n` +
      `✅ 同步至公會 Google 試算表\n` +
      `✅ 一般會員自動修改伺服器暱稱\n\n` +

      `暱稱格式：角色名稱等級職業/其他角色\n` +
      `範例：晴晴兒175冰雷/164夜使者/140主教\n\n` +

      `⚠️ 若你是伺服器擁有者、管理員，或你的最高身分組高於機器人，Discord 將無法讓 Bot 自動改名，請依照 Bot 提供的格式自行修改。\n\n` +

      `━━━━━━━━━━━━━━\n\n` +

      `**2️⃣ 王團重要連結**\n\n` +
      `🔹 王團報名： <#1493861592151097344>\n` +
      `🔹 每週佈告欄： <#1493595715992289452>\n` +
      `🔹 當日王團提醒： <#1489135137135525908>\n\n` +

      `━━━━━━━━━━━━━━\n\n` +

      `**3️⃣ 🤖 公會功能**\n\n` +
      `⊹┊-🤖-ethereal指令中心： <#1526335381954498630>\n\n` +

      `想快速了解公會 Bot 的所有功能嗎？\n` +
      `請前往 Bot 指令中心查看完整教學與最新公告。\n\n` +

      `目前已開放：\n` +
      `🌟 活躍系統\n` +
      `🔮 占卜系統\n` +
      `🎵 Jockie Music\n\n` +

      `⚠️ 請依照各功能說明，至對應頻道使用相關指令，避免影響其他成員聊天。\n\n` +

      `━━━━━━━━━━━━━━\n\n` +

      `**4️⃣ 🎁 公會福利**\n\n` +
      `💋 公會好康： <#1526299439428534423>\n\n` +

      `✨ EtheReal 擁有專屬公會名牌，歡迎大家一起使用！\n\n` +

      `🔍 紙娃娃搜尋關鍵字：**EtheReal**\n\n` +

      `⚠️ 購買前請注意：\n` +
      `每個部位皆有 **兩種版本**：\n` +
      `🔹 坐下沒有造型\n` +
      `🔹 坐下有造型\n\n` +

      `📌 建議購買前先預覽角色「坐下」的動作，再選擇自己喜歡的版本。\n\n` +

      `🏷️ Discord 也提供公會專屬標籤，歡迎大家一起使用。\n\n` +

      `🍁 歡迎加入 EtheReal～ 🍁`
    )
    .setThumbnail(
      member.user.displayAvatarURL({
        extension: "png",
        size: 256
      })
    )
    .setFooter({
      text: "請點擊下方按鈕完成角色登記"
    });

  return {
    embeds: [embed],
    components: [createRegisterButtonRow()]
  };
}

function createExistingMemberRegisterPanel(member) {
  const embed = new EmbedBuilder()
    .setColor("#9B59FF")
    .setTitle("📝 EtheReal 角色登記")
    .setDescription(
      `${member}，請點擊下方的 **【📝 登記角色】** 按鈕完成角色資料登記。\n\n` +

      `完成登記後，Bot 將會：\n` +
      `✅ 建立或更新角色資料\n` +
      `✅ 同步至公會 Google 試算表\n` +
      `✅ 一般會員自動修改 Discord 暱稱\n\n` +

      `**暱稱格式**\n` +
      `角色名稱等級職業/其他角色\n\n` +

      `例如：晴晴兒175冰雷/164夜使者/140主教\n\n` +

      `⚠️ 管理員、伺服器擁有者，或身分組高於 Bot 的成員，請依照完成後顯示的格式自行修改暱稱。`
    )
    .setThumbnail(
      member.user.displayAvatarURL({
        extension: "png",
        size: 256
      })
    )
    .setFooter({
      text: "已登記過的成員也可以重新登記並更新完整資料"
    });

  return {
    embeds: [embed],
    components: [createRegisterButtonRow()]
  };
}

function createJobSelect(
  customId = "character_register_job",
  placeholder = "請選擇主要職業"
) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(placeholder)
    .addOptions(
      JOBS.map(job => ({
        label: job,
        value: job
      }))
    );

  return new ActionRowBuilder().addComponents(menu);
}

function createRegisterModal(job) {
  const modal = new ModalBuilder()
    .setCustomId(`character_register_modal:${job}`)
    .setTitle(`角色登記｜${job}`);

  const nameInput = new TextInputBuilder()
    .setCustomId("character_name")
    .setLabel("角色名稱")
    .setPlaceholder("例如：晴晴兒")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(20);

  const levelInput = new TextInputBuilder()
    .setCustomId("character_level")
    .setLabel("角色等級")
    .setPlaceholder("例如：168")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(3);

  modal.addComponents(
    new ActionRowBuilder().addComponents(nameInput),
    new ActionRowBuilder().addComponents(levelInput)
  );

  return modal;
}

function createLevelUpdateModal(target = "main", initial = "") {
  const modal = new ModalBuilder()
    .setCustomId(`character_update_level_modal:${target}`)
    .setTitle("更新角色等級");

  const levelInput = new TextInputBuilder()
    .setCustomId("character_new_level")
    .setLabel("新的角色等級")
    .setPlaceholder("例如：168")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(3);

  if (initial) levelInput.setValue(String(initial));
  modal.addComponents(
    new ActionRowBuilder().addComponents(levelInput)
  );

  return modal;
}
function extraList(data) {
  return splitLegacy(data.extraCharacters);
}
function parseExtra(text) { return v421Extra(text); }
function createTargetSelect(data, requested = "") {
  const options = [{label: `主號｜${data.level}${data.job}`, value: "main"}];
  extraList(data).slice(0,24).forEach((text,i) => {
    if (parseExtra(text) && text.length <= 40 && !text.includes(":")) options.push({label: `小號 ${i+1}｜${text}`.slice(0,100), value: String(i)});
  });
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
    .setCustomId(`character_level_target:${requested}`)
    .setPlaceholder("選擇要更新的角色").addOptions(options));
}
function createExtraModal(job) {
  return new ModalBuilder().setCustomId(`character_add_extra_modal:${job}`).setTitle(`新增小號｜${job}`)
    .addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
      .setCustomId("character_new_level").setLabel("角色等級").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(3)));
}

async function ensureCharacterSheet(sheets, spreadsheetId) {
  const metadata = await sheets.spreadsheets.get({
    spreadsheetId
  });

  const exists = metadata.data.sheets?.some(
    sheet =>
      sheet.properties?.title === CHARACTER_SHEET_NAME
  );

  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            addSheet: {
              properties: {
                title: CHARACTER_SHEET_NAME
              }
            }
          }
        ]
      }
    });
  }

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${CHARACTER_SHEET_NAME}!A1:J1`,
    valueInputOption: "RAW",
    requestBody: {
      values: [[
        "GuildID",
        "Discord ID",
        "Discord名稱",
        "角色名稱",
        "角色等級",
        "主要職業",
        "其他角色",
        "完整暱稱",
        "最後更新",
        "里程碑紀錄"
      ]]
    }
  });
}

async function getCharacterRegistration(
  sheets,
  spreadsheetId,
  guildId,
  userId
) {
  await ensureCharacterSheet(
    sheets,
    spreadsheetId
  );

  const result =
    await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${CHARACTER_SHEET_NAME}!A2:J`
    });

  const rows = result.data.values || [];

  const rowIndex = rows.findIndex(
    row =>
      row[0] === guildId &&
      row[1] === userId
  );

  if (rowIndex < 0) {
    return null;
  }

  const row = rows[rowIndex];

  return {
    rowNumber: rowIndex + 2,
    guildId: row[0] || "",
    userId: row[1] || "",
    discordName: row[2] || "",
    characterName: row[3] || "",
    level: Number(row[4]) || 0,
    job: row[5] || "",
    extraCharacters: row[6] || "",
    nickname: row[7] || "",
    updatedAt: row[8] || "",
    milestoneRaw: row[9] || ""
  };
}

async function saveCharacterRegistration(
  sheets,
  spreadsheetId,
  data,
  milestoneLedger = null
) {
  await ensureCharacterSheet(
    sheets,
    spreadsheetId
  );

  const existing =
    await getCharacterRegistration(
      sheets,
      spreadsheetId,
      data.guildId,
      data.userId
    );

  const values = [[
    data.guildId,
    data.userId,
    data.discordName,
    data.characterName,
    data.level,
    data.job,
    data.extraCharacters,
    data.nickname,
    data.updatedAt
  ]];

  if (milestoneLedger !== null) values[0].push(JSON.stringify(milestoneLedger));

  if (existing) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range:
        `${CHARACTER_SHEET_NAME}!A` +
        `${existing.rowNumber}:${milestoneLedger === null ? "I" : "J"}` +
        `${existing.rowNumber}`,
      valueInputOption: "RAW",
      requestBody: {
        values
      }
    });
  } else {
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${CHARACTER_SHEET_NAME}!A:I`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: {
        values
      }
    });
  }
}

function buildNickname(data) {
  const full = [
    `${data.characterName}${data.level}${data.job}`,
    data.extraCharacters
  ]
    .filter(Boolean)
    .join("/");

  return {
    full,
    nickname: full.slice(0, 32)
  };
}

async function trySetNickname(
  member,
  nickname,
  reason
) {
  if (member.id === member.guild.ownerId) {
    return {changed:false, message:`👑 你是伺服器擁有者，角色資料可正常更新，但 Discord 不允許 Bot 修改你的暱稱。請手動修改為：**${nickname}**`};
  }
  try {
    await member.setNickname(
      nickname,
      reason
    );

    return {
      changed: true,
      message:
        `✅ 暱稱已修改為：**${nickname}**`
    };
  } catch (error) {
    console.error(
      "角色系統改暱稱失敗：",
      error
    );

    return {
      changed: false,
      message:
        "⚠️ Discord 無法自動修改你的暱稱。\n" +
        "可能是你為管理員、伺服器擁有者，" +
        "或你的最高身分組高於機器人。\n" +
        `請自行修改為：**${nickname}**`
    };
  }
}

async function sendRegistrationLog(
  interaction,
  data,
  action = "角色登記完成", before = null
) {
  const channel =
    interaction.guild.channels.cache.get(
      REGISTER_LOG_CHANNEL_ID
    );

  if (!channel?.isTextBased()) {
    return;
  }

  const embed = new EmbedBuilder()
    .setColor("#57F287")
    .setTitle(`✅ ${action}`)
    .setThumbnail(
      interaction.user.displayAvatarURL({
        extension: "png",
        size: 256
      })
    )
    .addFields(
      {
        name: "Discord 成員",
        value: `${interaction.user}`,
        inline: true
      },
      {
        name: "角色名稱",
        value: data.characterName,
        inline: true
      },
      {
        name: "主要角色",
        value: `${data.level}${data.job}`,
        inline: true
      },
      {
        name: "其他角色",
        value:
          data.extraCharacters || "無",
        inline: false
      },
      {
        name: "完整暱稱",
        value: data.nickname,
        inline: false
      }
    )
    .setTimestamp();

  if (before !== null) embed.addFields({name:"修改前",value:before.slice(0,1024)||"無"},{name:"修改後",value:buildNickname(data).full.slice(0,1024)||"無"});
  await channel.send({
    embeds: [embed]
  });
}

function formatCharacterEmbed(user, data) {
  return new EmbedBuilder()
    .setColor("#58A6FF")
    .setTitle(
      `🍁 ${data.characterName} 的角色資料`
    )
    .setThumbnail(
      user.displayAvatarURL({
        extension: "png",
        size: 256
      })
    )
    .addFields(
      {name:"主號",value:`Lv.${data.level} ${data.job}`,inline:false},
      {
        name: "其他角色",
        value:
          data.extraCharacters || "無",
        inline: false
      },
      {
        name: "暱稱格式",
        value:
          data.nickname ||
          buildNickname(data).nickname,
        inline: false
      },
      {
        name: "最後更新",
        value:
          data.updatedAt || "未記錄",
        inline: false
      }
    );
}

function createRegisteredMemberPanel(
  user,
  data
) {
  const embed =
    formatCharacterEmbed(user, data)
      .setDescription(
        `你已經完成角色登記，可以使用下方按鈕更新資料。\n已登記 ${1+extraList(data).length} 隻角色｜完整暱稱 ${buildNickname(data).full.length}/32 字${buildNickname(data).full.length>32?"（超過上限）":""}`
      );

  const row =
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(
          "character_edit_full"
        )
        .setLabel("修改完整資料")
        .setEmoji("✏️")
        .setStyle(
          ButtonStyle.Primary
        ),

      new ButtonBuilder()
        .setCustomId(
          "character_update_level"
        )
        .setLabel("更新等級")
        .setEmoji("⬆️")
        .setStyle(
          ButtonStyle.Success
        ),
      new ButtonBuilder().setCustomId("character_add_extra").setLabel("新增小號").setEmoji("➕").setStyle(ButtonStyle.Secondary)
    );

  return {
    embeds: [embed],
    components: [row,
      new ActionRowBuilder().addComponents(v3Button("job","修改職業"),v3Button("promote","更換主號"),v3Button("order","調整順序"),v3Button("delete","刪除小號",ButtonStyle.Danger)),
      new ActionRowBuilder().addComponents(v3Button("name","修改角色名稱"),v3Button("sync","重新同步暱稱"))]
  };
}

function v3Button(id,label,style=ButtonStyle.Secondary) {
  return new ButtonBuilder().setCustomId(`v3:${id}`).setLabel(label).setStyle(style);
}
function v3Snapshot(data) {
  return require("crypto").createHash("sha256").update(JSON.stringify([data.characterName,data.level,data.job,data.extraCharacters])).digest("hex").slice(0,16);
}
function v3Select(data,action) {
  const options=[];
  if(action === "job") options.push({label:`主號｜${data.level}${data.job}`,value:"main"});
  extraList(data).slice(0,24).forEach((x,i)=>{
    if(action === "delete" || action === "order" || parseExtra(x)) options.push({label:`小號 ${i+1}｜${x}`.slice(0,100),value:String(i)});
  });
  if(!options.length) return null;
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId(`v3:pick:${action}:${v3Snapshot(data)}`).setPlaceholder("選擇角色").addOptions(options));
}
function v3Modal(id,title,label,value,max=20) {
  const input=new TextInputBuilder().setCustomId("value").setLabel(label).setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(max);
  if(value) input.setValue(String(value));
  return new ModalBuilder().setCustomId(`v3:${id}`).setTitle(title).addComponents(new ActionRowBuilder().addComponents(input));
}

// V4.1: read-only guild directory and statistics.
// V4.2.1: conservative legacy-format recognition (read only).
function v421Level(raw) {
  const t=String(raw ?? '').normalize('NFKC').trim();
  const m=t.match(/^(?:Lv\.?\s*)?(\d{1,3})\s*(?:等|級)?$/i);
  return m ? Number(m[1]) : NaN;
}
// V4.4: exact aliases; unknown text is retained for diagnostics.
const JOB_ALIASES = new Map(Object.entries({
  '刀':'暗影神偷','刀賊':'暗影神偷','鏢':'夜使者','鏢賊':'夜使者','暗殺者':'夜使者',
  '祭司':'主教','僧侶':'主教','龍騎':'黑騎士','龍騎士':'黑騎士','火':'黑騎士',
  '弩':'神射手','弩手':'神射手','冰':'冰雷','槍手':'槍神','格鬥家':'拳霸',
  '槍神':'槍神','火毒':'火毒','暗影':'暗影神偷','神偷':'暗影神偷',
  '聖騎':'聖騎士','騎士':'聖騎士','黑騎':'黑騎士','標賊':'夜使者','標':'夜使者',
  '十字軍':'英雄','見習騎士':'聖騎士','槍騎兵':'黑騎士',
  '冰雷巫師':'冰雷','冰雷魔導士':'冰雷','火毒巫師':'火毒','火毒魔導士':'火毒',
  '獵人':'箭神','遊俠':'箭神','狙擊手':'神射手','刺客':'夜使者',
  '打手':'拳霸','鬥士':'拳霸','神槍手':'槍神','神射手':'神射手'
}));
function canonicalJob(raw) {
  const t=String(raw ?? '').normalize('NFKC').trim();
  return JOB_ALIASES.get(t) || t;
}
function v421Extra(raw) {
  const t=String(raw).normalize('NFKC').trim();
  const m=t.match(/^(?:Lv\.?\s*)?(\d{1,3})\s*(?:等|級)?\s*([^\d]+)$/i);
  const r=t.match(/^([^\d]+?)\s*(\d{1,3})\s*(?:等|級)?$/);
  const c=m?{level:Number(m[1]),job:canonicalJob(m[2])}:r?{level:Number(r[2]),job:canonicalJob(r[1])}:null;
  return c && c.level>=1 && c.level<=300 && JOBS.includes(c.job) ? c : null;
}
function splitLegacy(raw) {
  return String(raw ?? '').split(/[/／、,，;；\n]+/).map(x=>x.trim()).filter(Boolean).flatMap(original=>{
    const t=original.normalize('NFKC').trim();
    if(v421Extra(t)) return [original];
    const parts=t.match(/(?:Lv\.?\s*)?\d{1,3}\s*(?:等|級)?\s*[^\d]+/gi)||[];
    // Only split if the entire string is consumed and every role is recognized.
    if(parts.length>1 && parts.join('')===t && parts.every(v421Extra)) return parts.map(x=>x.trim());
    return [original];
  });
}
async function v41Read(sheets, spreadsheetId, guildId) {
  const result = await sheets.spreadsheets.values.get({spreadsheetId, range: `${CHARACTER_SHEET_NAME}!A2:I`});
  const members = new Map();
  (result.data.values || []).forEach((r,i)=>{
    if (String(r[0]) !== guildId || !r[1]) return;
    members.set(String(r[1]), {name: String(r[3] || '未命名'), level: v421Level(r[4]), job: canonicalJob(r[5]), extraCharacters: r[6] || '', row:i+2, rawLevel:r[4], rawJob:r[5], updatedAt:r[8] || "", userId:String(r[1])});
  });
  const issues = [], characters = [];
  for (const [userId, m] of members.entries()) {
    m.characters = [];
    const add = (c, slot, raw) => {
      const reason = !c ? '無法辨識等級與職業格式' : !Number.isInteger(c.level) || c.level < 1 || c.level > 300 ? '等級缺失或不在 1～300 範圍' : !c.job.trim() ? '缺少職業' : !JOBS.includes(canonicalJob(c.job)) ? '未辨識職業名稱' : '';
      if(reason) {issues.push({name:m.name,userId,row:m.row,slot,raw,reason}); return;}
      const entry = {userId, name:m.name, level:c.level, job:canonicalJob(c.job), slot};
      m.characters.push(entry); characters.push(entry);
    };
    add(m, '主號', `等級：${m.rawLevel ?? '空白'}／職業：${m.rawJob ?? '空白'}`);
    splitLegacy(m.extraCharacters).forEach((raw,i)=>add(v421Extra(raw),`小號 ${i+1}`,raw));
  }
  return {members:[...members.values()], characters, invalid:issues.length, issues};
}
async function v421Handle(message, content, sheets, spreadsheetId) {
  if(content !== '-異常角色') return false;
  // Resolve current guild ownership and member permissions from Discord if cache is insufficient.
  let authorized = hasCharacterStaffAccess(message.guild, message.member, message.author.id);
  if (!authorized) {
    try {
      const guild = await message.guild.fetch();
      const member = await guild.members.fetch({user: message.author.id, force: true});
      authorized = hasCharacterStaffAccess(guild, member, message.author.id);
    } catch (error) { console.error('異常角色權限重新驗證失敗', error); }
  }
  if (!authorized) {
    await message.reply('此功能僅供伺服器擁有者、管理員或指定公會幹部使用（V4.4）。'); return true;
  }
  const {issues}=await v41Read(sheets,spreadsheetId,message.guild.id);
  const lines=issues.map((x,i)=>`${i+1}. **${v41Safe(x.name)}**｜${x.slot}｜試算表第 ${x.row} 列\n原始資料：${v41Safe(x.raw)}\n原因：${x.reason}`);
  // Send diagnostics privately to avoid exposing member records in public channels.
  const dm=await message.author.createDM().catch(()=>null);
  if(!dm) {await message.reply('無法開啟私訊，請開啟伺服器成員私訊後重試。'); return true;}
  try {
    await v41Send({channel:dm},'⚠️ EtheReal｜角色資料異常清單',lines.length?lines:['沒有發現格式異常。'],`共 ${issues.length} 筆｜唯讀檢查｜V4.4`);
    await message.reply('異常檢查結果已傳送至你的私訊。');
  } catch(error) {console.error('異常清單私訊失敗',error); await message.reply('無法傳送私訊，請確認私訊設定後重試。');}
  return true;
}
function v41Safe(s) {
  return String(s).replace(/[\r\n\t]/g,' ').replace(/@/g,'＠').replace(/([\\`*_~|<>])/g,'\\$1').slice(0,100);
}
async function v41Send(message, title, lines, note='') {
  const pages = []; let page = ''; let count = 0;
  for (const raw of lines) {
    const line = raw.slice(0,3000);
    if (page && (page.length + line.length + 2 > 1800 || count >= 8)) {pages.push(page); page=''; count=0;}
    page += (page ? '\n\n' : '') + line; count++;
  }
  if (page || !pages.length) pages.push(page || '沒有符合的資料。');
  for (let i=0;i<pages.length;i++) {
    const embed = new EmbedBuilder().setColor('#9B59FF').setTitle(title).setDescription(pages[i]).setFooter({text:`第 ${i+1}/${pages.length} 頁${note ? '｜'+note : ''}`});
    await message.channel.send({embeds:[embed], allowedMentions:{parse:[]}});
  }
}
async function v41Handle(message, content, sheets, spreadsheetId) {
  const match = content.match(/^-(公會名冊|角色查詢|職業統計|公會統計)(?:\s+(.*))?$/);
  if (!match) return false;
  if (!message.member?.roles.cache.has(REGISTER_ROLE_ID) && !message.member?.permissions.has('Administrator')) {
    await message.reply('此功能僅供公會成員使用。'); return true;
  }
  const [,cmd,arg=''] = match;
  if (cmd === '角色查詢' && !arg.trim()) {
    await message.reply('使用方式：`-角色查詢 冰雷`、`-角色查詢 晴晴兒`、`-角色查詢 175`（指定等級）、`-角色查詢 170+`（至少170等）'); return true;
  }
  const {members,characters,invalid} = await v44Active(message,sheets,spreadsheetId);
  const note = `依試算表登記資料統計${invalid ? `｜${invalid} 筆格式異常未計入` : ''}`;
  const avg = a => a.length ? (a.reduce((sum,c)=>sum+c.level,0)/a.length).toFixed(1) : '—';
  const mains = characters.filter(c=>c.slot==='主號');
  const extras = characters.filter(c=>c.slot!=='主號');
  let lines = [];
  if (cmd==='公會名冊') {
    members.sort((a,b)=>b.level-a.level || a.name.localeCompare(b.name,'zh-Hant'));
    lines = members.map((m,i)=>`${i+1}. **${v41Safe(m.name)}**\n${m.characters.map(c=>`${c.level}${v41Safe(c.job)}`).join(' / ') || '資料格式異常'}`);
  } else if (cmd==='角色查詢') {
    const q=arg.trim().toLowerCase(); const alias=canonicalJob(arg); 
    const numeric=q.match(/^(\d{1,3})(\+)?$/);
    const found=characters.filter(c=>numeric ? (numeric[2] ? c.level>=Number(numeric[1]) : c.level===Number(numeric[1])) : c.name.toLowerCase().includes(q)||c.job.toLowerCase().includes(q)||c.job===alias);
    found.sort((a,b)=>b.level-a.level);
    lines=found.map(c=>`**${v41Safe(c.name)}**\nLv.${c.level} ${v41Safe(c.job)} · ${c.slot}`);
  } else if (cmd==='職業統計') {
    const stats=JOBS.map(job=>({job,main:mains.filter(c=>c.job===job).length,extra:extras.filter(c=>c.job===job).length})).filter(x=>x.main+x.extra>0).sort((a,b)=>(b.main+b.extra)-(a.main+a.extra));
    const max=Math.max(1,...stats.map(x=>x.main+x.extra));
    const chart=stats.map(x=>{const total=x.main+x.extra; const n=Math.max(1,Math.round(total/max*10)); const m=Math.round(n*x.main/total); return `**${x.job}**　${total} 隻\n${'🟪'.repeat(m)}${'🟦'.repeat(n-m)}　主 ${x.main} · 小 ${x.extra}`;});
    await v41Send(message,'🍁 EtheReal｜職業分布',chart,`🟪 主號 ${mains.length}｜🟦 小號 ${extras.length}｜${note}`);
    return true;
  } else {
    lines=[`登記成員：**${members.length} 人**`,`角色總數：**${characters.length} 隻**`,`主號：${mains.length} 隻｜平均 ${avg(mains)} 等`,`小號：${extras.length} 隻｜平均 ${avg(extras)} 等`,`全部角色平均：**${avg(characters)} 等**`];
  }
  await v41Send(message,`🍁 EtheReal｜${cmd}`,lines,note);
  return true;
}

function v42Rank(characters) {
  const sorted = [...characters].sort((a,b)=>b.level-a.level || a.name.localeCompare(b.name,'zh-Hant') || a.userId.localeCompare(b.userId) || a.slot.localeCompare(b.slot));
  let rank=0;
  return sorted.map((c,i)=>{ if(i===0 || c.level!==sorted[i-1].level) rank=i+1; return {...c,rank}; });
}
async function v42Handle(message, content, sheets, spreadsheetId) {
  const match=content.match(/^-(等級排行|主號排行|小號排行|全角色排行|職業排行|我的排名)(?:\s+(.*))?$/);
  if(!match) return false;
  if(!message.member?.roles.cache.has(REGISTER_ROLE_ID) && !message.member?.permissions.has('Administrator')) {await message.reply('此功能僅供公會成員使用。'); return true;}
  const [,cmd,raw='']=match; const job=canonicalJob(raw);
  if(cmd==='職業排行' && !JOBS.includes(job)) {await message.reply('使用方式：`-職業排行 冰雷`\n可選職業：'+JOBS.join('／')); return true;}
  const {characters,invalid}=await v44Active(message,sheets,spreadsheetId);
  const mains=characters.filter(c=>c.slot==='主號'), extras=characters.filter(c=>c.slot!=='主號');
  const note='依登記等級統計｜同等級並列'+(invalid?`｜${invalid} 筆異常未計入`:'');
  const line=c=>`${c.rank===1?'🥇':c.rank===2?'🥈':c.rank===3?'🥉':'#'+c.rank} **${v41Safe(c.name)}**\nLv.${c.level} ${v41Safe(c.job)} · ${c.slot}`;
  let lines;
  if(cmd==='我的排名') {
    const mine=characters.filter(c=>c.userId===message.author.id);
    const rankAll=v42Rank(characters), rankMain=v42Rank(mains), rankExtra=v42Rank(extras);
    const get=(list,c)=>list.find(x=>x.userId===c.userId && x.slot===c.slot)?.rank;
    lines=mine.map(c=>`**${c.slot}｜Lv.${c.level} ${v41Safe(c.job)}**\n全角色：第 ${get(rankAll,c)} 名／${characters.length} 隻｜${c.slot==='主號'?'主號':'小號'}：第 ${get(c.slot==='主號'?rankMain:rankExtra,c)} 名｜職業：第 ${get(v42Rank(characters.filter(x=>x.job===c.job)),c)} 名`);
  } else {
    const pool=cmd==='小號排行'?extras:cmd==='全角色排行'?characters:cmd==='職業排行'?characters.filter(c=>c.job===job):mains;
    lines=v42Rank(pool).map(line);
  }
  await v41Send(message,`🍁 EtheReal｜${cmd}${cmd==='職業排行'?' '+job:''}`,lines,note);
  return true;
}

const V44_REMINDER_CHANNEL = "1487061918182015096";
const V44_DAYS = 30;
const v44Locks = new Set();
const v44Sent = new Map();
function v44Date(raw) {
  const m=String(raw).trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[ T]*(上午|下午)?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) return NaN;
  let h=Number(m[5]||0); if(m[4]) h=h%12+(m[4]==='下午'?12:0);
  const t=Date.UTC(+m[1],+m[2]-1,+m[3],h-8,+(m[6]||0),+(m[7]||0));
  const check=new Date(t+8*3600000);
  return check.getUTCFullYear()===+m[1] && check.getUTCMonth()===+m[2]-1 && check.getUTCDate()===+m[3] && h<24 && +(m[6]||0)<60 && +(m[7]||0)<60 ? t : NaN;
}
async function v44Snapshot(message,sheets,spreadsheetId) {
  const all=await message.guild.members.fetch();
  const active=all.filter(m=>!m.user.bot && m.roles.cache.has(REGISTER_ROLE_ID));
  const data=await v41Read(sheets,spreadsheetId,message.guild.id);
  const registered=data.members.filter(m=>active.has(m.userId));
  const ids=new Set(registered.map(m=>m.userId));
  const missing=[...active.values()].filter(m=>!ids.has(m.id));
  const stale=registered.filter(m=>Number.isFinite(v44Date(m.updatedAt)) && Date.now()-v44Date(m.updatedAt)>=V44_DAYS*86400000);
  const unknown=registered.filter(m=>!Number.isFinite(v44Date(m.updatedAt)));
  const departed=data.members.filter(m=>!all.has(m.userId));
  return {active,registered,ids,missing,stale,unknown,departed,data};
}
async function v44Active(message,sheets,spreadsheetId) {
  const x=await v44Snapshot(message,sheets,spreadsheetId);
  return {members:x.registered,characters:x.data.characters.filter(c=>x.ids.has(c.userId)),invalid:x.data.issues.filter(c=>x.ids.has(c.userId)).length};
}
async function v44Handle(message,content,sheets,spreadsheetId) {
  const m=content.match(/^-(未登記名單|登記進度|未更新名單|提醒登記|提醒更新|退會名單)(?:\s+(確認))?$/);
  if(!m) return false;
  if(!hasCharacterStaffAccess(message.guild,message.member,message.author.id)) {await message.reply('此功能僅供公會幹部使用。');return true;}
  const cmd=m[1], reminder=cmd.startsWith('提醒');
  const x=await v44Snapshot(message,sheets,spreadsheetId);
  const names=a=>a.map(z=>`**${v41Safe(z.name || z.displayName)}**`);
  let lines=[];
  if(cmd==='登記進度') {const pct=x.active.size?Math.round(x.registered.length/x.active.size*100):0;const n=Math.round(pct/10);lines=[`**${pct}%**　${'█'.repeat(n)}${'░'.repeat(10-n)}`,`現役成員：${x.active.size} 人　已登記：${x.registered.length} 人`,`未登記：${x.missing.length} 人　30 天未更新：${x.stale.length} 人`,`日期不明：${x.unknown.length} 人`];}
  else if(cmd==='未登記名單') lines=names(x.missing);
  else if(cmd==='退會名單') lines=names(x.departed);
  else if(cmd==='未更新名單') lines=[...x.stale.map(z=>`**${v41Safe(z.name)}**\n最後更新：${v41Safe(z.updatedAt)}`),...x.unknown.map(z=>`**${v41Safe(z.name)}** · 日期不明（不自動提醒）`)];
  else {
    const targets=(cmd==='提醒登記'?x.missing.map(z=>z.id):x.stale.map(z=>z.userId));
    if(!m[2]) {await message.reply(`符合條件 ${targets.length} 人。確認發送請輸入 \`-${cmd} 確認\`。`);return true;}
    const key=message.guild.id+':'+cmd;
    if(v44Locks.has(key)){await message.reply('提醒正在發送中。');return true;}
    v44Locks.add(key);
    try {
      const channel=await message.guild.channels.fetch(V44_REMINDER_CHANNEL);
      if(!channel?.isTextBased() || typeof channel.send!=='function') throw new Error('提醒頻道不可發送');
      let sent=0;
      for(let i=0;i<targets.length;i+=40){const ids=targets.slice(i,i+40).filter(id=>Date.now()-(v44Sent.get(key+':'+id)||0)>=86400000);if(!ids.length)continue;
        await channel.send({content:`🍁 ${cmd==='提醒登記'?'角色登記提醒：有空請輸入 `-登記角色` 完成登記。':'角色更新提醒：若角色資料有變動，請輸入 `-更新等級` 更新資料。'}\n${ids.map(id=>`<@${id}>`).join(' ')}`,allowedMentions:{parse:[],users:ids}});
        ids.forEach(id=>v44Sent.set(key+':'+id,Date.now()));sent+=ids.length;
      }
      await message.reply(`已提醒 ${sent} 人；其餘無需提醒或本次執行期間 24 小時內已提醒。`);
    } finally {v44Locks.delete(key);}
    return true;
  }
  await v41Send(message,`🍁 EtheReal｜${cmd}`,lines,'現役成員依公會身分組判定');return true;
}

function setupRegistration(client) {
  const sheets = createSheetsClient();
  const spreadsheetId = process.env.SHEET_ID;

  client.on(
    "guildMemberUpdate",
    async (oldMember, newMember) => {
      try {
        const hadRole =
          oldMember.roles.cache.has(
            REGISTER_ROLE_ID
          );

        const hasRole =
          newMember.roles.cache.has(
            REGISTER_ROLE_ID
          );

        if (hadRole || !hasRole) {
          return;
        }

        const channel =
          newMember.guild.channels.cache.get(
            REGISTER_CHANNEL_ID
          );

        if (channel?.isTextBased()) {
          await channel.send(
            createRegisterPanel(newMember)
          );
        }
      } catch (error) {
        console.error(
          "角色登記面板發送失敗：",
          error
        );
      }
    }
  );

  client.on(
    "messageCreate",
    async message => {
      try {
        if (
          message.author.bot ||
          !message.guild
        ) {
          return;
        }

        const content =
          message.content.trim();

        if (await v44Handle(message, content, sheets, spreadsheetId)) return;
        if (await v421Handle(message, content, sheets, spreadsheetId)) return;
        if (await v42Handle(message, content, sheets, spreadsheetId)) return;
        if (await v41Handle(message, content, sheets, spreadsheetId)) return;

        if (
          [
            "-登記角色",
            "-角色登記"
          ].includes(content)
        ) {
          const data =
            await getCharacterRegistration(
              sheets,
              spreadsheetId,
              message.guild.id,
              message.author.id
            );

          if (data) {
            await message.channel.send(
              createRegisteredMemberPanel(
                message.author,
                data
              )
            );
          } else {
            await message.channel.send(
              createExistingMemberRegisterPanel(
                message.member
              )
            );
          }

          return;
        }

        if (
          content === "-我的角色"
        ) {
          const data =
            await getCharacterRegistration(
              sheets,
              spreadsheetId,
              message.guild.id,
              message.author.id
            );

          if (!data) {
            await message.reply(
              "你尚未登記角色，" +
              "請先輸入 `-登記角色`。"
            );

            return;
          }

          await message.reply({
            embeds: [
              formatCharacterEmbed(
                message.author,
                data
              )
            ]
          });

          return;
        }

        if (
          content.startsWith(
            "-更新等級"
          )
        ) {
          const match =
            content.match(
              /^-更新等級(?:\s+(\d{1,3}))?$/
            );

          if (!match) {
            await message.reply(
              "格式錯誤，請輸入：`-更新等級 168`"
            );

            return;
          }

          const newLevel =
            match[1] ? Number(match[1]) : null;

          if (
            newLevel !== null && (newLevel < 1 || newLevel > 300)
          ) {
            await message.reply(
              "角色等級請填入 1～300 之間的數字。"
            );

            return;
          }

          const data =
            await getCharacterRegistration(
              sheets,
              spreadsheetId,
              message.guild.id,
              message.author.id
            );

          if (!data) {
            await message.reply(
              "你尚未登記角色，" +
              "請先輸入 `-登記角色`。"
            );

            return;
          }

          await message.reply({content: "請選擇要更新的角色（再確認等級）：", components: [createTargetSelect(data, newLevel === null ? "" : String(newLevel))]});

          return;
        }

        if (
          [
            "-更新職業",
            "-更新角色"
          ].includes(content)
        ) {
          const data =
            await getCharacterRegistration(
              sheets,
              spreadsheetId,
              message.guild.id,
              message.author.id
            );

          if (!data) {
            await message.reply(
              "你尚未登記角色，" +
              "請先輸入 `-登記角色`。"
            );

            return;
          }

          await message.reply({
            content:
              "請選擇新的主要職業：",
            components: [
              createJobSelect(
                "character_update_job",
                "請選擇新的主要職業"
              )
            ]
          });

          return;
        }
      } catch (error) {
        console.error(
          "角色文字指令處理失敗：",
          error
        );

        await message
          .reply(
            "角色系統發生錯誤，" +
            "請稍後再試或通知管理員。"
          )
          .catch(() => {});
      }
    }
  );

  client.on(
    "interactionCreate",
    async interaction => {
      try {

        if (interaction.customId?.startsWith("v3:")) {
          const [, step, action, hash, target] = interaction.customId.split(":");
          // All changes use the clicking member's own registration.
          if (interaction.isButton() && ["job","promote","order","delete"].includes(step)) {
            await interaction.deferReply({ephemeral:true});
            const data=await getCharacterRegistration(sheets,spreadsheetId,interaction.guild.id,interaction.user.id);
            if(!data) return interaction.editReply("請先登記角色。");
            const row=v3Select(data,step);
            return interaction.editReply(row?{content:"請選擇角色：",components:[row]}:"沒有可操作的小號。");
          }
          if(interaction.isButton() && step === "name") {
            return interaction.showModal(v3Modal("rename","修改角色名稱","新的角色名稱","",20));
          }
          if(interaction.isStringSelectMenu() && step === "pick") {
            const selected=interaction.values[0];
            if(action === "job") return interaction.reply({ephemeral:true,content:"請選擇新職業：",components:[createJobSelect(`v3:apply:job:${hash}:${selected}`,"選擇新職業")]});
            if(action === "order") return interaction.showModal(v3Modal(`apply:order:${hash}:${selected}`,"調整小號順序","移至第幾個小號（從 1 開始）","",2));
            return interaction.reply({ephemeral:true,content:action === "delete"?"確定刪除選定小號？":"確定將選定小號設為主號？原主號將移入小號，角色名稱維持不變。",components:[new ActionRowBuilder().addComponents(v3Button(`apply:${action}:${hash}:${selected}`,"確認",ButtonStyle.Danger),v3Button("cancel","取消"))]});
          }
          if(interaction.isButton() && step === "cancel") return interaction.update({content:"已取消。",components:[]});
          await interaction.deferReply({ephemeral:true});
          const data=await getCharacterRegistration(sheets,spreadsheetId,interaction.guild.id,interaction.user.id);
          if(!data) return interaction.editReply("請先登記角色。");
          if(step === "apply" && hash !== v3Snapshot(data)) return interaction.editReply("資料已變更，請重新開啟面板操作。");
          const before=buildNickname(data).full;
          const extras=extraList(data);
          const index=Number(target);
          let label="";
          if(step === "rename" && interaction.isModalSubmit()) {
            const name=interaction.fields.getTextInputValue("value").trim();
            if(!name || name.includes("/")) return interaction.editReply("名稱不可空白或包含斜線。");
            data.characterName=name; label="修改角色名稱";
          } else if(step === "sync" && interaction.isButton()) { label="重新同步暱稱"; }
          else if(step === "apply") {
            if(target !== "main" && (!Number.isInteger(index)||index<0||index>=extras.length)) return interaction.editReply("角色不存在。");
            if(action === "job" && interaction.isStringSelectMenu()) {
              const job=interaction.values[0];
              if(!JOBS.includes(job)) return interaction.editReply("職業無效。");
              if(target === "main") data.job=job;
              else {const old=parseExtra(extras[index]); if(!old) return interaction.editReply("舊資料格式不符。"); extras[index]=`${old.level}${job}`;}
              label="修改角色職業";
            } else if(action === "delete" && interaction.isButton() && target !== "main") {extras.splice(index,1);label="刪除小號";}
            else if(action === "promote" && interaction.isButton() && target !== "main") {
              const old=parseExtra(extras[index]); if(!old) return interaction.editReply("舊資料格式不符。");
              extras[index]=`${data.level}${data.job}`;data.level=old.level;data.job=old.job;label="更換主號";
            } else if(action === "order" && interaction.isModalSubmit() && target !== "main") {
              const raw=interaction.fields.getTextInputValue("value").trim();const pos=Number(raw);
              if(!/^\d+$/.test(raw)||pos<1||pos>extras.length) return interaction.editReply(`請輸入 1～${extras.length}。`);
              extras.splice(pos-1,0,extras.splice(index,1)[0]);label="調整小號順序";
            } else return interaction.editReply("操作無效。");
            data.extraCharacters=extras.join("/");
          } else return interaction.editReply("操作無效。");
          data.discordName=interaction.user.username;
          data.updatedAt=new Date().toLocaleString("zh-TW",{timeZone:"Asia/Taipei"});
          const names=buildNickname(data);data.nickname=names.nickname;
          await saveCharacterRegistration(sheets,spreadsheetId,data);
          const nick=await trySetNickname(interaction.member,data.nickname,label);
          await sendRegistrationLog(interaction,data,label,before).catch(console.error);
          return interaction.editReply({...createRegisteredMemberPanel(interaction.user,data),content:`✅ ${label}完成。\n${nick.message}\n📄 Google 試算表已同步。${names.full.length>32?"\n⚠️ 完整暱稱超過 32 字，Discord 暱稱已截短，試算表仍保留角色資料。":""}`});
        }

        if (interaction.isButton() && interaction.customId === "character_add_extra") {
          await interaction.reply({content:"請選擇小號職業：", components:[createJobSelect("character_add_extra_job", "請選擇小號職業")], ephemeral:true});
          return;
        }
        if (interaction.isStringSelectMenu() && interaction.customId === "character_add_extra_job") {
          if (!JOBS.includes(interaction.values[0])) return interaction.reply({content:"職業無效。",ephemeral:true});
          await interaction.showModal(createExtraModal(interaction.values[0]));
          return;
        }
        if (interaction.isStringSelectMenu() && interaction.customId.startsWith("character_level_target:")) {
          const target = interaction.values[0];
          // Bind selection to the displayed character, not just its position.
          const option = interaction.component.options.find(o => o.value === target);
          if (!option) return interaction.reply({content:"請重新選擇角色。",ephemeral:true});
          const snapshot = option.label.split("｜").slice(1).join("｜");
          await interaction.showModal(createLevelUpdateModal(`${target}:${snapshot}`, interaction.customId.split(":")[1]));
          return;
        }
        if (interaction.isModalSubmit() && interaction.customId.startsWith("character_add_extra_modal:")) {
          await interaction.deferReply({ephemeral:true});
          const job = interaction.customId.split(":")[1];
          const raw = interaction.fields.getTextInputValue("character_new_level").trim();
          const level = Number(raw);
          if (!JOBS.includes(job) || !/^\d{1,3}$/.test(raw) || level < 1 || level > 300) return interaction.editReply("請填入有效職業及 1～300 等級。");
          const data = await getCharacterRegistration(sheets, spreadsheetId, interaction.guild.id, interaction.user.id);
          if (!data) return interaction.editReply("請先登記主號。");
          const extras = extraList(data);
          if (extras.length >= 24) return interaction.editReply("最多支援 24 個小號。");
          extras.push(`${level}${job}`);
          data.extraCharacters = extras.join("/");
          data.discordName = interaction.user.username;
          data.updatedAt = new Date().toLocaleString("zh-TW", {timeZone:"Asia/Taipei"});
          data.nickname = buildNickname(data).nickname;
          await saveCharacterRegistration(sheets, spreadsheetId, data);
          const nick = await trySetNickname(interaction.member, data.nickname, "新增小號");
          await sendRegistrationLog(interaction,data,"新增小號完成").catch(console.error);
          await interaction.editReply({...createRegisteredMemberPanel(interaction.user,data),content:`✅ 已新增 ${level}${job}。\n${nick.message}\n📄 Google 試算表已同步。`});
          return;
        }

        if (
          interaction.isButton() &&
          interaction.customId ===
            "character_edit_full"
        ) {
          await interaction.reply({
            content:
              "請重新選擇你的主要職業：",
            components: [
              createJobSelect()
            ],
            ephemeral: true
          });

          return;
        }

        if (
          interaction.isButton() &&
          interaction.customId ===
            "character_update_level"
        ) {
          await interaction.deferReply({ephemeral:true});
          const data = await getCharacterRegistration(sheets, spreadsheetId, interaction.guild.id, interaction.user.id);
          if (!data) return interaction.editReply("請先登記主號。");
          await interaction.editReply({content:"請選擇要更新的角色：", components:[createTargetSelect(data)]});

          return;
        }

        if (
          interaction.isButton() &&
          interaction.customId ===
            "character_register_start"
        ) {
          if (
            !interaction.member.roles.cache.has(
              REGISTER_ROLE_ID
            )
          ) {
            await interaction.reply({
              content:
                "你需要先在規章公告領取成員身分組，才能登記角色。",
              ephemeral: true
            });

            return;
          }

          await interaction.reply({
            content:
              "請先選擇你的主要職業：",
            components: [
              createJobSelect()
            ],
            ephemeral: true
          });

          return;
        }

        if (
          interaction.isStringSelectMenu() &&
          interaction.customId ===
            "character_register_job"
        ) {
          await interaction.showModal(
            createRegisterModal(
              interaction.values[0]
            )
          );

          return;
        }

        if (
          interaction.isStringSelectMenu() &&
          interaction.customId ===
            "character_update_job"
        ) {
          await interaction.deferReply({
            ephemeral: true
          });

          const data =
            await getCharacterRegistration(
              sheets,
              spreadsheetId,
              interaction.guild.id,
              interaction.user.id
            );

          if (!data) {
            await interaction.editReply(
              "你尚未登記角色，" +
              "請先輸入 `-登記角色`。"
            );

            return;
          }

          data.job =
            interaction.values[0];

          data.discordName =
            interaction.user.username;

          data.updatedAt =
            new Date().toLocaleString(
              "zh-TW",
              {
                timeZone:
                  "Asia/Taipei"
              }
            );

          const names =
            buildNickname(data);

          data.nickname =
            names.nickname;

          await saveCharacterRegistration(
            sheets,
            spreadsheetId,
            data
          );

          const nickResult =
            await trySetNickname(
              interaction.member,
              data.nickname,
              "更新主要職業"
            );

          await sendRegistrationLog(
            interaction,
            data,
            "角色職業更新完成"
          );

          await interaction.editReply(
            `✅ 主要職業已更新為 **${data.job}**。\n` +
            `${nickResult.message}\n` +
            "📄 Google 試算表已同步。"
          );

          return;
        }
                if (
          interaction.isModalSubmit() &&
          interaction.customId.startsWith("character_update_level_modal:")
        ) {
          await interaction.deferReply({
            ephemeral: true
          });

          const levelText =
            interaction.fields
              .getTextInputValue(
                "character_new_level"
              )
              .trim();

          if (
            !/^\d{1,3}$/.test(
              levelText
            )
          ) {
            await interaction.editReply(
              "角色等級只能填入 1～3 位數字。"
            );

            return;
          }

          const newLevel =
            Number(levelText);

          if (
            newLevel < 1 ||
            newLevel > 300
          ) {
            await interaction.editReply(
              "角色等級請填入 1～300 之間的數字。"
            );

            return;
          }

          const data =
            await getCharacterRegistration(
              sheets,
              spreadsheetId,
              interaction.guild.id,
              interaction.user.id
            );

          if (!data) {
            await interaction.editReply(
              "你尚未登記角色，" +
              "請先輸入 `-登記角色`。"
            );

            return;
          }

          const [, target, snapshot] = interaction.customId.split(":");
          const before = buildNickname(data).full;
          let updatedJob = data.job;
          let previousLevel = data.level;
          if (target === "main") {
            if (`${data.level}${data.job}` !== snapshot) return interaction.editReply("角色資料已變更，請重新選擇。");
            data.level = newLevel;
          } else {
            const extras = extraList(data);
            const index = Number(target);
            const selected = parseExtra(extras[index] || "");
            if (!Number.isInteger(index) || !selected || extras[index] !== snapshot) return interaction.editReply("角色資料已變更，請重新選擇。");
            updatedJob = selected.job;
            previousLevel = selected.level;
            extras[index] = `${newLevel}${updatedJob}`;
            data.extraCharacters = extras.join("/");
          }

          data.discordName =
            interaction.user.username;

          data.updatedAt =
            new Date().toLocaleString(
              "zh-TW",
              {
                timeZone:
                  "Asia/Taipei"
              }
            );

          const names =
            buildNickname(data);

          data.nickname =
            names.nickname;

          let ledger = {};
          try { ledger = JSON.parse(data.milestoneRaw || "{}"); if (!ledger || typeof ledger !== "object" || Array.isArray(ledger)) throw new Error("invalid ledger"); }
          catch (error) { return interaction.editReply("里程碑紀錄格式異常，請通知管理員，未修改資料。"); }
          const key = canonicalJob(updatedJob);
          const crossed = JOBS.includes(key) ? milestoneCrossings(previousLevel, newLevel, Number(ledger[key]) || 0) : [];
          if (JOBS.includes(key)) ledger[key] = Math.max(Number(ledger[key]) || 0, previousLevel, newLevel);
          await saveCharacterRegistration(sheets, spreadsheetId, data, ledger);
          await sendMilestone(interaction, updatedJob, previousLevel, newLevel, crossed, target);


          const nickResult =
            await trySetNickname(
              interaction.member,
              data.nickname,
              "更新角色等級"
            );

          await sendRegistrationLog(
            interaction,
            data,
            "角色等級更新完成", before
          );

          await interaction.editReply(
            `✅ 等級已更新為 **${newLevel}${updatedJob}**。\n` +
            `${nickResult.message}\n` +
            "📄 Google 試算表已同步。"
          );

          return;
        }

        if (
          interaction.isModalSubmit() &&
          interaction.customId.startsWith(
            "character_register_modal:"
          )
        ) {
          await interaction.deferReply({
            ephemeral: true
          });

          const job =
            interaction.customId.split(
              ":"
            )[1];

          const characterName =
            interaction.fields
              .getTextInputValue(
                "character_name"
              )
              .trim();

          const levelText =
            interaction.fields
              .getTextInputValue(
                "character_level"
              )
              .trim();

          const previous = await getCharacterRegistration(sheets, spreadsheetId, interaction.guild.id, interaction.user.id);
          const extraCharacters = previous?.extraCharacters || "";

          if (
            !/^\d{1,3}$/.test(
              levelText
            )
          ) {
            await interaction.editReply(
              "角色等級只能填入 1～3 位數字，請重新登記。"
            );

            return;
          }

          const level =
            Number(levelText);

          if (
            level < 1 ||
            level > 300
          ) {
            await interaction.editReply(
              "角色等級請填入 1～300 之間的數字。"
            );

            return;
          }

          const updatedAt =
            new Date().toLocaleString(
              "zh-TW",
              {
                timeZone:
                  "Asia/Taipei"
              }
            );

          const data = {
            guildId:
              interaction.guild.id,

            userId:
              interaction.user.id,

            discordName:
              interaction.user.username,

            characterName,

            level,

            job,

            extraCharacters,

            nickname: "",

            updatedAt
          };

          const names =
            buildNickname(data);

          data.nickname =
            names.nickname;

          await saveCharacterRegistration(
            sheets,
            spreadsheetId,
            data
          );

          const nickResult =
            await trySetNickname(
              interaction.member,
              data.nickname,
              "完成角色登記"
            );

          await sendRegistrationLog(
            interaction,
            data
          );

          const truncatedNotice =
            names.full.length > 32
              ? "\n⚠️ Discord 暱稱上限為 32 字，因此建議暱稱已自動截短。"
              : "";

          await interaction.editReply({
            ...createRegisteredMemberPanel(interaction.user, data),
            content: "✅ 角色登記完成！\n" + nickResult.message + truncatedNotice + "\n📄 資料已同步至 Google 試算表。\n可點擊「新增小號」繼續登記。"
          });

          return;
        }
      } catch (error) {
        console.error(
          "角色系統處理失敗：",
          error
        );

        const text =
          "角色系統發生錯誤，請稍後再試，" +
          "或通知管理員查看 Northflank Log。";

        if (
          interaction.deferred ||
          interaction.replied
        ) {
          await interaction
            .editReply(text)
            .catch(() => {});
        } else {
          await interaction
            .reply({
              content: text,
              ephemeral: true
            })
            .catch(() => {});
        }
      }
    }
  );
}

module.exports = {
  setupRegistration
};
