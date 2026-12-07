export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { content, title } = req.body || req.query || {};
  if (!content) return res.status(400).json({ error: '缺少 content 参数' });

  const cookie = (process.env.ICITY_COOKIE || '').replace(/[\r\n]/g, '').trim();
  if (!cookie) return res.status(500).json({ error: '未配置Cookie' });
  
  const url = 'https://icity.ly/activities?act_id=301';

  try {
    const formData = new URLSearchParams();
    formData.append('activity[data][comment]', content);
    formData.append('activity[data][title]', title || '来自远方的碎碎念');
    formData.append('activity[data][user_privacy]', '0');

    const response = await fetch(url, {
      method: 'POST',
      // 伪装成真实的 Chrome 浏览器，骗过 iCity 的防火墙
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': cookie,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      body: formData.toString(),
      redirect: 'follow' // 自动跟随发帖成功后的跳转
    });

    // 判断是否发送成功
    if (response.status >= 200 && response.status < 400) {
      return res.status(200).json({ success: true, message: "接口连通，大概率发布成功了！" });
    } else {
      // 如果失败了，把 iCity 的原始回复前 100 个字符发出来，方便我们查错
      const errorText = await response.text();
      return res.status(response.status).json({ 
        error: `iCity拒绝了请求 (状态码 ${response.status})`,
        details: errorText.substring(0, 100) 
      });
    }
  } catch (error) {
    return res.status(500).json({ error: '网络请求崩溃: ' + error.message });
  }
}
