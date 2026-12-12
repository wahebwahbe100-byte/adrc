'use strict';
(() => {
  if (new URLSearchParams(location.search).get('jahr') === '2023') {
    document.querySelectorAll('[data-return][href$="#reise-capd"]').forEach(link => {
      link.hash = 'reise-capd-2023';
    });
  }
})();
