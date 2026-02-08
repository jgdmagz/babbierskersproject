(() => {
    const heartsBg = document.getElementById('heartsBg');
    const questionContainer = document.getElementById('questionContainer');
    const yesContainer = document.getElementById('yesContainer');
    const yesBtn = document.getElementById('yesBtn');
    const noBtn = document.getElementById('noBtn');

    // --- Floating hearts background ---
    const heartEmojis = ['\u2764\uFE0F', '\uD83D\uDC95', '\uD83D\uDC96', '\uD83D\uDC97', '\uD83D\uDC98', '\uD83D\uDC9D', '\uD83E\uDE77', '\uD83D\uDC8C'];

    function spawnHeart() {
        const heart = document.createElement('div');
        heart.className = 'floating-heart';
        heart.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];

        const x = Math.random() * 100;
        const size = 16 + Math.random() * 32;
        const duration = 4 + Math.random() * 6;

        heart.style.left = x + '%';
        heart.style.fontSize = size + 'px';
        heart.style.animationDuration = duration + 's';

        heartsBg.appendChild(heart);

        setTimeout(() => {
            heart.remove();
        }, duration * 1000);
    }

    // Spawn hearts continuously
    setInterval(spawnHeart, 300);
    // Spawn a batch immediately
    for (let i = 0; i < 15; i++) {
        setTimeout(spawnHeart, i * 100);
    }

    // --- Show buttons after word animation finishes ---
    // 5 words, each delayed by 0.5s starting at 0.3s, animation is 0.7s
    // Last word starts at: 0.3 + 4*0.5 = 2.3s, finishes at 3.0s
    const buttonsContainer = document.getElementById('buttonsContainer');
    const title = document.querySelector('.title');

    setTimeout(() => {
        buttonsContainer.classList.remove('hidden');
        title.classList.add('pulse-active');
    }, 3200);

    // --- Repelling "No" button ---
    // The No button runs away from the cursor like repelling magnets

    function getDistance(x1, y1, x2, y2) {
        return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    }

    const REPEL_DISTANCE = 80; // How close the cursor needs to be before it repels
    const REPEL_STRENGTH = 5; // How far it nudges each time

    function repelNoButton(e) {
        const rect = noBtn.getBoundingClientRect();
        const btnCenterX = rect.left + rect.width / 2;
        const btnCenterY = rect.top + rect.height / 2;

        const mouseX = e.clientX;
        const mouseY = e.clientY;

        const dist = getDistance(mouseX, mouseY, btnCenterX, btnCenterY);

        if (dist < REPEL_DISTANCE) {
            // Calculate direction away from mouse
            const angle = Math.atan2(btnCenterY - mouseY, btnCenterX - mouseX);

            // Calculate new position
            let newX = btnCenterX + Math.cos(angle) * REPEL_STRENGTH;
            let newY = btnCenterY + Math.sin(angle) * REPEL_STRENGTH;

            // Keep within viewport bounds
            const margin = 20;
            const halfW = rect.width / 2;
            const halfH = rect.height / 2;

            newX = Math.max(halfW + margin, Math.min(window.innerWidth - halfW - margin, newX));
            newY = Math.max(halfH + margin, Math.min(window.innerHeight - halfH - margin, newY));

            // Convert to offset from its natural position
            const parentRect = noBtn.offsetParent.getBoundingClientRect();
            const naturalX = parentRect.left + noBtn.offsetLeft + halfW;
            const naturalY = parentRect.top + noBtn.offsetTop + halfH;

            // Use fixed positioning for freedom of movement
            noBtn.style.position = 'fixed';
            noBtn.style.left = (newX - halfW) + 'px';
            noBtn.style.top = (newY - halfH) + 'px';
            noBtn.style.transition = 'left 0.3s ease-out, top 0.3s ease-out';
            noBtn.style.zIndex = '100';
        }
    }

    document.addEventListener('mousemove', repelNoButton);

    // Also handle touch for mobile — repel on touch near the button
    document.addEventListener('touchmove', (e) => {
        if (e.touches.length > 0) {
            repelNoButton({
                clientX: e.touches[0].clientX,
                clientY: e.touches[0].clientY
            });
        }
    }, { passive: true });

    // --- Yes button ---
    yesBtn.addEventListener('click', () => {
        // Burst of hearts from center
        burstHearts();

        // Switch to celebration screen
        questionContainer.classList.add('hidden');
        yesContainer.classList.remove('hidden');

        // Spawn hearts faster after yes
        const fastHearts = setInterval(spawnHeart, 100);
        setTimeout(() => clearInterval(fastHearts), 5000);
    });

    // --- No button click (just in case they somehow click it) ---
    noBtn.addEventListener('click', () => {
        // Make the Yes button bigger as a hint
        yesBtn.style.transform = 'scale(1.3)';
        yesBtn.style.boxShadow = '0 0 60px #ff4d6dff';

        // Spawn extra hearts
        for (let i = 0; i < 10; i++) {
            setTimeout(spawnHeart, i * 50);
        }
    });

    // --- Heart burst effect ---
    function burstHearts() {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;

        for (let i = 0; i < 30; i++) {
            const heart = document.createElement('div');
            heart.className = 'burst-heart';
            heart.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];

            const angle = (Math.PI * 2 * i) / 30;
            const distance = 100 + Math.random() * 300;
            const tx = Math.cos(angle) * distance;
            const ty = Math.sin(angle) * distance;

            heart.style.left = cx + 'px';
            heart.style.top = cy + 'px';
            heart.style.setProperty('--tx', tx + 'px');
            heart.style.setProperty('--ty', ty + 'px');
            heart.style.fontSize = (1.5 + Math.random() * 2) + 'rem';

            document.body.appendChild(heart);

            setTimeout(() => heart.remove(), 1500);
        }
    }
})();
