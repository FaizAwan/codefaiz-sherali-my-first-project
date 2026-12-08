(function () {
  "use strict";

  // Mobile menu toggle
  var toggle = document.querySelector(".menu-toggle");
  var mobileMenu = document.getElementById("mobile-menu");
  if (toggle && mobileMenu) {
    toggle.addEventListener("click", function () {
      var open = mobileMenu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  // Contact form validation and save
  var form = document.getElementById("contact-form");
  if (form && window.SchoolDB) {
    var alertBox = document.getElementById("form-alert");

    function setError(input, message) {
      var err = form.querySelector('[data-error-for="' + input.id + '"]');
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (err) err.textContent = message || "";
    }

    function validate() {
      var ok = true;
      var name = form.elements["name"];
      var email = form.elements["email"];
      var phone = form.elements["phone"];
      var message = form.elements["message"];

      setError(name, name.value.trim().length < 2 ? "Please enter your full name." : "");
      if (name.value.trim().length < 2) ok = false;

      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      setError(email, emailOk ? "" : "Enter a valid email address.");
      if (!emailOk) ok = false;

      var phoneOk = /^[0-9+\-\s]{7,20}$/.test(phone.value.trim());
      setError(phone, phoneOk ? "" : "Enter a valid phone number.");
      if (!phoneOk) ok = false;

      setError(message, message.value.trim().length < 10 ? "Message should be at least 10 characters." : "");
      if (message.value.trim().length < 10) ok = false;

      return ok;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      alertBox.className = "alert";
      alertBox.textContent = "";

      if (!validate()) {
        alertBox.className = "alert alert-error";
        alertBox.textContent = "Please fix the highlighted fields and try again.";
        return;
      }

      try {
        var db = SchoolDB.load();
        db.contacts.push({
          id: SchoolDB.nextId(db.contacts),
          name: form.elements["name"].value.trim(),
          email: form.elements["email"].value.trim(),
          phone: form.elements["phone"].value.trim(),
          message: form.elements["message"].value.trim(),
          createdAt: new Date().toISOString()
        });
        SchoolDB.save(db);
        form.reset();
        alertBox.className = "alert alert-success";
        alertBox.textContent = "Thank you! Our team will contact you within one working day.";
      } catch (err) {
        alertBox.className = "alert alert-error";
        alertBox.textContent = "We could not save your message. Please try again.";
      }
    });
  }
})();