// input.js — keyboard and button wiring for the play screen.
export function bindInput({ onSubmit, onClear }) {
  const input = document.getElementById("word-input");
  const forgeBtn = document.getElementById("btn-forge");

  const submit = () => {
    const value = input.value;
    input.value = "";
    onSubmit(value);
    input.focus();
  };

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape") {
      input.value = "";
      onClear();
    }
  });
  forgeBtn.addEventListener("click", submit);
  return { focus: () => input.focus() };
}

export function bindButtons({ onStart, onAgain }) {
  document.getElementById("btn-start").addEventListener("click", onStart);
  document.getElementById("btn-again").addEventListener("click", onAgain);
}
