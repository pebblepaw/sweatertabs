'use strict';

const sweaterUrl = chrome.runtime.getURL('newtab.html');

function isNewTab(url) {
  return (
    url === 'chrome://newtab/' ||
    url === 'dia://newtab/' ||
    (typeof url === 'string' && (
      url.startsWith('chrome://start-page/') ||
      url.startsWith('dia://start-page/')
    ))
  );
}

function showSweater(tabId, url) {
  if (!isNewTab(url)) return;
  chrome.tabs.update(tabId, { url: sweaterUrl }).catch(() => {});
}

chrome.tabs.onUpdated.addListener((tabId, change) => showSweater(tabId, change.url));
chrome.tabs.onCreated.addListener(tab => showSweater(tab.id, tab.pendingUrl || tab.url));
