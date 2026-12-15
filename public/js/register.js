// Game Vault - register page
// checks the sign up form before it gets sent so people see what's wrong right away

document.querySelector("#passwordAgain").addEventListener("input", checkPasswordsMatch);
document.querySelector("#registerForm").addEventListener("submit", validateForm);

// shows if the passwords match while you're typing the second one
function checkPasswordsMatch() {
  let password = document.querySelector("#password").value;
  let passwordAgain = document.querySelector("#passwordAgain").value;
  let passwordError = document.querySelector("#passwordError");

  if (passwordAgain.length == 0) {
    passwordError.textContent = "";
    return;
  }

  if (password == passwordAgain) {
    passwordError.textContent = "Passwords match!";
    passwordError.style.color = "green";
  } else {
    passwordError.textContent = "Passwords don't match";
    passwordError.style.color = "red";
  }
}

function validateForm(event) {
  event.preventDefault();

  let isValid = true;

  // trim so a username that's just spaces doesn't count
  let username = document.querySelector("#username").value.trim();
  let usernameError = document.querySelector("#usernameError");
  usernameError.textContent = "";
  usernameError.style.color = "red";

  if (username.length < 3 || username.length > 50) {
    usernameError.textContent = "Username has to be 3 to 50 characters";
    isValid = false;
  }

  let password = document.querySelector("#password").value;
  let passwordAgain = document.querySelector("#passwordAgain").value;
  let passwordError = document.querySelector("#passwordError");
  passwordError.textContent = "";
  passwordError.style.color = "red";

  if (password.length < 8) {
    passwordError.textContent = "Password needs at least 8 characters";
    isValid = false;
  } else if (password != passwordAgain) {
    passwordError.textContent = "Passwords don't match";
    isValid = false;
  }

  if (isValid) {
    document.querySelector("#registerForm").submit();
  }
}
