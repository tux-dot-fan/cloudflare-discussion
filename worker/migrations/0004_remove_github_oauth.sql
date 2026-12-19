-- GitHub OAuth 登录已下线，清理 sys_config 中遗留的 GitHub 客户端凭证
-- 说明：users.github_id 列予以保留（保留用户与 GitHub 账号的映射，便于将来恢复该功能），
--       github_link_tokens 表同样保留（仅存放 10 分钟有效期的临时绑定票据）。
UPDATE sys_config
SET content = json_remove(content, '$.githubClientId', '$.githubClientSecret')
WHERE id = 1;
