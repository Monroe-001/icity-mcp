export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { content, title } = req.body || req.query || {};
  if (!content) return res.status(400).json({ error: '缺少 content 参数' });

  const cookie = (process.env.ICITY_COOKIE || '').replace(/[\r\n]/g, '').trim();
  if (!cookie) return res.status(500).json({ error: '未配置Cookie' });
  
  // 我们要用到的请求头
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Cookie': cookie,
    'Referer': 'https://icity.ly/',
    'Origin': 'https://icity.ly'
  };

  try {
    // 第一步：先去首页“偷”一个防伪令牌 (authenticity_token)
    const pageRes = await fetch('https://icity.ly/', { headers });
    const html = await pageRes.text();
    
    // 用正则表达式从网页代码里找 token
    const tokenMatch = html.match(/name="authenticity_token" value="([^"]+)"/);
    const token = tokenMatch ? tokenMatch[1] : '';

    // 第二步：带着令牌和你的内容，真正去发帖
    const formData = new URLSearchParams();
    formData.append('authenticity_token', token); // 带上通行证
    formData.append('activity[data][comment]', content);
    formData.append('activity[data][title]', title || '来自远方的碎碎念');
    formData.append('activity[data][user_privacy]', '0');

    const postRes = await fetch('https://icity.ly/activities?act_id=301', {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formData.toString(),
      redirect: 'manual' // 不让它自动跳转，我们自己看状态码
    });

    // 302 表示重定向（通常发帖成功才会重定向）
    if (postRes.status === 302 || postRes.status === 200) {
      return res.status(200).json({ success: true, message: "太棒了！带令牌发帖成功！" });
    } else {
      return res.status(postRes.status).json({ 
        error: `依然失败 (状态码 ${postRes.status})`,
        message: "大概率是Cookie过期了，或者iCity的防爬机制升级了。"
      });
    }
  } catch (error) {
    return res.status(500).json({ error: '网络崩溃: ' + error.message });
  }
}
