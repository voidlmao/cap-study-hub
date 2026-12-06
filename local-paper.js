// Some issuers put solutions on the cover. Keep only reviewed practice pages in the reader.
globalThis.LocalPaper = (() => {
  let library;
  let cached;
  function loadLibrary() {
    if (!library) library = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'vendor/pdf-lib.min.js';
      script.onload = () => resolve(globalThis.PDFLib.PDFDocument);
      script.onerror = () => { library = null; script.remove(); reject(Error('無法載入題本閱讀工具，請再試一次。')); };
      document.head.append(script);
    });
    return library;
  }

  async function extract(file, descriptor) {
    if (file.size > 50 * 1024 * 1024) throw Error('檔案過大，請選擇學校發布的原始題本。');
    const bytes = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
    if (hash !== descriptor.sha256) throw Error('檔案與這份試卷不符，請選擇學校發布的原始 PDF。');
    const PDFDocument = await loadLibrary();
    const input = await PDFDocument.load(bytes);
    const output = await PDFDocument.create();
    for (const page of await output.copyPages(input, descriptor.pages.map(n => n-1))) output.addPage(page);
    const blob = new Blob([await output.save()], {type:'application/pdf'});
    if (cached) URL.revokeObjectURL(cached.url);
    cached = {hash, url:URL.createObjectURL(blob)};
  }

  function mount(container, row) {
    const descriptor = row.localPaper;
    const originalPage = Number(new URL(row.pdf,document.baseURI).hash.slice(6));
    const page = descriptor.pages.indexOf(originalPage)+1;
    if (cached?.hash === descriptor.sha256 && page > 0) {
      const link = document.createElement('a');
      link.className = 'btn';
      link.target = '_blank';
      link.rel = 'noopener';
      link.href = cached.url+'#page='+page;
      link.textContent = '閱讀作答用題本（原卷第 '+originalPage+' 頁）';
      container.replaceChildren(link);
      return;
    }
    const label = document.createElement('label');
    const input = document.createElement('input');
    const status = document.createElement('p');
    input.type = 'file';
    input.accept = 'application/pdf,.pdf';
    label.textContent = '選取原始題本 PDF';
    label.append(input);
    status.setAttribute('role','status');
    status.textContent = '請先從下方「題目來源」儲存這份試卷，再於此選檔。檔案只在本機讀取，閱讀時會隱藏答案頁。';
    container.replaceChildren(label,status);
    input.onchange = async () => {
      if (!input.files.length) return;
      input.disabled = true;
      status.textContent = '正在準備作答用題本…';
      try {
        await extract(input.files[0], descriptor);
        if (container.isConnected) mount(container,row);
      } catch (error) {
        status.textContent = error.message || '無法讀取題本，請重新選檔。';
        input.value = '';
        input.disabled = false;
      }
    };
  }
  return {mount};
})();
