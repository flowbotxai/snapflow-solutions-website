// Unpublished local preview only. Never submit or persist entered details.
for(const form of document.querySelectorAll('[data-referral-form]')){form.addEventListener('submit',event=>{event.preventDefault();const output=form.querySelector('[data-referral-result]');if(output)output.textContent='This preview does not submit or save details.';});}
