const dateDisplay = document.querySelector(".date");
const hoursDisplay = document.querySelector(".time-hours");
const minutesDisplay = document.querySelector(".time-minutes");

function updateDateTime() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");

    dateDisplay.textContent = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
    hoursDisplay.textContent = pad(now.getHours());
    minutesDisplay.textContent = pad(now.getMinutes());
}

updateDateTime();
setInterval(updateDateTime, 1000);