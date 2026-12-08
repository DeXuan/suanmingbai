# 安全说明

本项目由「浏览器端应用 + 同源数据服务」组成：无账号体系，方案快照保存在本站 PostgreSQL（以匿名签名 Cookie 区分），本机 sessionStorage 仅作缓存；CSP `connect-src 'self'` 只允许同源请求。

如果你发现安全问题（例如 XSS、依赖漏洞、隐私泄露），请不要公开提交 Issue，优先通过 GitHub 的「Security → Report a vulnerability」私下报告。我们会在确认后尽快修复并在版本说明中致谢。

请勿在 Issue/PR 中粘贴真实姓名、身份证号、银行卡号等个人敏感数据。
