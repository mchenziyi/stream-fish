chrome.runtime.onInstalled.addListener(async () => {
  const dynamicRules = [
    {
      id: 100,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'Referer', operation: 'set', value: 'https://live.bilibili.com/' },
          { header: 'Origin', operation: 'set', value: 'https://live.bilibili.com' }
        ]
      },
      condition: {
        regexFilter: '.*\\.(bilivideo\\.com|bilivideo\\.cn|bilibili\\.com).*',
        resourceTypes: ['xmlhttprequest', 'media', 'other']
      }
    }
  ];

  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeIds = existing.map(r => r.id);

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: removeIds,
    addRules: dynamicRules
  });

  console.log('[Stream Fish] v2.1 已安装，Referer 伪装规则已注册');
});
