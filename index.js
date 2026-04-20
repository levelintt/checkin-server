const express = require('express');
const fs = require('fs');
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const app = express();

app.use(express.json());

// 用 data.json 存数据，不用数据库
const DATA_FILE = './data.json';
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');

function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// 你的邮箱配置（已填好）
const transporter = nodemailer.createTransport({
  host: 'smtp.qq.com',
  port: 465,
  secure: true,
  auth: {
    user: '3169183899@qq.com',
    pass: 'oxgtofrevvgbdeic'
  }
});

// 签到接口
app.post('/checkin', (req, res) => {
  const { uid, email, time } = req.body;
  const list = readData();

  const index = list.findIndex(u => u.uid === uid);
  if (index >= 0) {
    list[index].time = time;
  } else {
    list.push({ uid, email, time });
  }

  writeData(list);
  res.json({ ok: true });
});

// 每小时检查一次，超过48小时就发提醒
cron.schedule('0 * * * *', async () => {
  const now = Math.floor(Date.now() / 1000);
  const limit = now - 48 * 3600;
  const list = readData();

  for (const user of list) {
    if (user.time < limit) {
      try {
        await transporter.sendMail({
          from: "安全提醒 <3169183899@qq.com>",
          to: user.email,
          subject: "亲友已48小时未签到，请确认安全",
          text: "您的亲友已超过48小时未进行安全签到，请尽快联系确认是否平安。"
        });
        console.log("已发送提醒：" + user.email);
      } catch (e) {
        console.error("发送失败：", e);
      }
    }
  }
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log("✅ 服务启动成功！");
});