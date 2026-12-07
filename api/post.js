export default async function handler(req, res) {
  // 允许跨域
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  // 从糯叽机拿到的参数
  const { content, title } = req.body || req.query || {};
  if (!content) return res.status(400).json({ error: '缺少 content 参数' });

  // 你的小号 Cookie 和 接口地址
  const cookie = process.env.ICITY_COOKIE;
  if (!cookie) return res.status(500).json({ error: '未配置Cookie' });
  
  // 注意这里：我把你截图里的真实接口地址搬过来了
  const url = 'https://icity.ly/activities?act_id=301';

  try {
    // 严格按照刚才抓包的表单格式拼接数据
    const formData = new URLSearchParams();
    formData.append('activity[data][comment]', content);
    formData.append('activity[data][title]', title || '来自远方的碎碎念'); // 如果没传标题，给个默认的
    formData.append('activity[data][user_privacy]', '0');

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded', // 必须用表单格式！
        'Cookie': cookie
      },
      body: formData.toString()
    });

    // 因为发帖成功网页会返回 HTML，所以别用 response.json()，直接用 response.text()
    const text = await response.text();
    
    // 简单判断一下有没有发成功（如果返回的页面里包含你发的内容，大概率就成了）
    if (text.includes(content) || response.status === 200) {
      return res.status(200).json({ success: true, message: "发布成功" });
    } else {
      return res.status(500).json({ error: "可能失败了，检查Cookie是否过期" });
    }
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
