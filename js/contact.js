/**
 * Contact page form.
 * Prototype only: the message is checked but not sent or stored anywhere.
 */
document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('contactForm');
  if (!form) return;
  var alertBox = document.getElementById('contactAlert');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.cname.value.trim();
    var email = form.cemail.value.trim();
    var subject = form.csubject.value.trim();
    var message = form.cmessage.value.trim();

    if (!name || !subject || !message || !/^\S+@\S+\.\S+$/.test(email)) {
      alertBox.className = 'alert alert-error show';
      alertBox.textContent = '❌ Please complete all fields with a valid email address.';
      return;
    }

    alertBox.className = 'alert alert-success show';
    alertBox.textContent = '✅ Thank you, ' + name + '! (Prototype — messages are not sent or stored yet.)';
    form.reset();
  });
});
