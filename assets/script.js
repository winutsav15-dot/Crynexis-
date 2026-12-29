document.addEventListener('DOMContentLoaded',()=>{
  const toggle=document.querySelector('.menu-toggle');
  const nav=document.querySelector('.nav');
  if(toggle&&nav) toggle.addEventListener('click',()=>{
    const open=nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded',String(open));
  });
  document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());

  const form=document.querySelector('[data-contact-form]');
  if(!form) return;
  const status=form.querySelector('.form-status');
  const submit=form.querySelector('button[type="submit"]');
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(status) status.textContent='Submitting your enquiry securely…';
    if(submit) submit.disabled=true;
    try {
      const response=await fetch('/api/contact',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(Object.fromEntries(new FormData(form).entries()))
      });
      const result=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(result.error||'Submission failed. Please try again.');
      form.reset();
      if(status) status.textContent='Thank you. Your enquiry has been securely received.';
    } catch(error) {
      if(status) status.textContent=error.message||'We could not submit your enquiry. Please try again.';
    } finally {
      if(submit) submit.disabled=false;
    }
  });
});