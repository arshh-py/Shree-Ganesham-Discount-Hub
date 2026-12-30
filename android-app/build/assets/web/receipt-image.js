// Remove religious decorations from the receipt before printing.
const originalPrint = window.print.bind(window);
window.print = async function () {
  const header = document.querySelector('#receipt .center');
  if (!header) return originalPrint();
  const title = header.querySelector('h2');
  while (header.firstElementChild && header.firstElementChild !== title) header.firstElementChild.remove();
  try {
    const qr = await appStore.get('settings','paymentQr');
    if(qr && qr.data) {
      const block=document.createElement('div');block.className='center';block.style.cssText='margin:4mm auto 2mm';
      const caption=document.createElement('strong');caption.textContent='SCAN & PAY';
      const image=new Image();image.src=qr.data;image.alt='Payment QR code';image.style.cssText='display:block;width:35mm;height:35mm;object-fit:contain;margin:2mm auto;image-rendering:pixelated';
      block.append(caption,image);document.getElementById('receipt').append(block);
      await image.decode();
    }
  } catch { alert('Payment QR load nahi hua. Bill save hai, lekin print cancel hai. QR dobara upload karke try karein.'); return; }
  originalPrint();
};
