(() => {
    const canvas = document.getElementById('puzzleCanvas');
    const ctx = canvas.getContext('2d');
    const newGameBtn = document.getElementById('newGameBtn');
    const imageInput = document.getElementById('imageInput');
    const winMessage = document.getElementById('winMessage');

    const GRID = 3;
    const PIECE_SIZE = 120;
    const TAB_SIZE = 25;
    const CANVAS_PADDING = 40;
    const SNAP_DISTANCE = 30;

    // Canvas size accounts for tabs extending beyond the grid
    const BOARD_SIZE = GRID * PIECE_SIZE;
    const CANVAS_SIZE = BOARD_SIZE + CANVAS_PADDING * 2 + TAB_SIZE * 2;

    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;

    // Offset so the grid is centered in the canvas
    const BOARD_OFFSET_X = CANVAS_PADDING + TAB_SIZE;
    const BOARD_OFFSET_Y = CANVAS_PADDING + TAB_SIZE;

    let sourceImage = null;
    let pieces = [];
    let draggingPiece = null;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    // Edge types: 0 = flat (border), 1 = tab (outward), -1 = blank (inward)
    // edges[row][col] = { top, right, bottom, left }
    let edges = [];

    // --- Default image (colorful gradient) ---
    function createDefaultImage() {
        const offscreen = document.createElement('canvas');
        offscreen.width = BOARD_SIZE;
        offscreen.height = BOARD_SIZE;
        const octx = offscreen.getContext('2d');

        // Colorful gradient background
        const grad1 = octx.createLinearGradient(0, 0, BOARD_SIZE, BOARD_SIZE);
        grad1.addColorStop(0, '#e94560');
        grad1.addColorStop(0.3, '#0f3460');
        grad1.addColorStop(0.6, '#16213e');
        grad1.addColorStop(1, '#e94560');
        octx.fillStyle = grad1;
        octx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

        // Add some circles for visual interest
        const colors = ['#533483', '#e94560', '#0f3460', '#00b4d8', '#90be6d'];
        for (let i = 0; i < 12; i++) {
            octx.beginPath();
            const x = Math.random() * BOARD_SIZE;
            const y = Math.random() * BOARD_SIZE;
            const r = 20 + Math.random() * 60;
            octx.arc(x, y, r, 0, Math.PI * 2);
            octx.fillStyle = colors[i % colors.length] + '88';
            octx.fill();
        }

        // Grid numbers for reference
        octx.fillStyle = '#fff';
        octx.font = 'bold 28px sans-serif';
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        for (let row = 0; row < GRID; row++) {
            for (let col = 0; col < GRID; col++) {
                const num = row * GRID + col + 1;
                octx.fillText(num, col * PIECE_SIZE + PIECE_SIZE / 2, row * PIECE_SIZE + PIECE_SIZE / 2);
            }
        }

        return offscreen;
    }

    // --- Generate random edge configuration ---
    function generateEdges() {
        edges = [];
        for (let row = 0; row < GRID; row++) {
            edges[row] = [];
            for (let col = 0; col < GRID; col++) {
                edges[row][col] = { top: 0, right: 0, bottom: 0, left: 0 };
            }
        }

        for (let row = 0; row < GRID; row++) {
            for (let col = 0; col < GRID; col++) {
                // Right edge
                if (col < GRID - 1) {
                    const type = Math.random() < 0.5 ? 1 : -1;
                    edges[row][col].right = type;
                    edges[row][col + 1].left = -type;
                }
                // Bottom edge
                if (row < GRID - 1) {
                    const type = Math.random() < 0.5 ? 1 : -1;
                    edges[row][col].bottom = type;
                    edges[row + 1][col].top = -type;
                }
            }
        }
    }

    // --- Draw a puzzle piece edge path ---
    // Draws from (startX, startY) to (endX, endY) with a tab/blank
    // direction: the edge type (1 = tab outward, -1 = blank inward, 0 = flat)
    // isVertical: true if this is a left/right edge (drawn top to bottom)
    function drawEdge(startX, startY, endX, endY, direction, isVertical) {
        if (direction === 0) {
            ctx.lineTo(endX, endY);
            return;
        }

        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;

        if (isVertical) {
            // Vertical edge (left/right side) — tab goes horizontal
            const len = endY - startY;
            const tabDir = direction;

            ctx.lineTo(startX, startY + len * 0.35);

            ctx.bezierCurveTo(
                startX, startY + len * 0.35,
                startX + tabDir * TAB_SIZE * 0.1, startY + len * 0.35,
                startX + tabDir * TAB_SIZE * 0.4, startY + len * 0.30
            );
            ctx.bezierCurveTo(
                startX + tabDir * TAB_SIZE * 1.0, startY + len * 0.20,
                startX + tabDir * TAB_SIZE * 1.0, startY + len * 0.80,
                startX + tabDir * TAB_SIZE * 0.4, startY + len * 0.70
            );
            ctx.bezierCurveTo(
                startX + tabDir * TAB_SIZE * 0.1, startY + len * 0.65,
                startX, startY + len * 0.65,
                startX, startY + len * 0.65
            );

            ctx.lineTo(endX, endY);
        } else {
            // Horizontal edge (top/bottom) — tab goes vertical
            const len = endX - startX;
            const tabDir = direction;

            ctx.lineTo(startX + len * 0.35, startY);

            ctx.bezierCurveTo(
                startX + len * 0.35, startY,
                startX + len * 0.35, startY + tabDir * TAB_SIZE * 0.1,
                startX + len * 0.30, startY + tabDir * TAB_SIZE * 0.4
            );
            ctx.bezierCurveTo(
                startX + len * 0.20, startY + tabDir * TAB_SIZE * 1.0,
                startX + len * 0.80, startY + tabDir * TAB_SIZE * 1.0,
                startX + len * 0.70, startY + tabDir * TAB_SIZE * 0.4
            );
            ctx.bezierCurveTo(
                startX + len * 0.65, startY + tabDir * TAB_SIZE * 0.1,
                startX + len * 0.65, startY,
                startX + len * 0.65, startY
            );

            ctx.lineTo(endX, startY);
        }
    }

    // --- Build the clipping path for a piece at position (px, py) on canvas ---
    function buildPiecePath(piece) {
        const { row, col, x, y } = piece;
        const e = edges[row][col];
        const s = PIECE_SIZE;

        ctx.beginPath();

        // Top-left corner
        ctx.moveTo(x, y);

        // Top edge (left to right)
        drawEdge(x, y, x + s, y, e.top, false);

        // Right edge (top to bottom)
        drawEdge(x + s, y, x + s, y + s, e.right, true);

        // Bottom edge (right to left) — reverse direction, flip tab
        drawEdge(x + s, y + s, x, y + s, -e.bottom, false);

        // Left edge (bottom to top) — reverse direction, flip tab
        drawEdge(x, y + s, x, y, -e.left, true);

        ctx.closePath();
    }

    // --- Create puzzle pieces ---
    function createPieces() {
        pieces = [];
        for (let row = 0; row < GRID; row++) {
            for (let col = 0; col < GRID; col++) {
                // Target position (where the piece belongs on the board)
                const targetX = BOARD_OFFSET_X + col * PIECE_SIZE;
                const targetY = BOARD_OFFSET_Y + row * PIECE_SIZE;

                pieces.push({
                    row,
                    col,
                    x: targetX,
                    y: targetY,
                    targetX,
                    targetY,
                    locked: false
                });
            }
        }
    }

    // --- Shuffle pieces to random positions ---
    function shufflePieces() {
        const margin = TAB_SIZE + 10;
        for (const piece of pieces) {
            piece.locked = false;
            piece.x = margin + Math.random() * (CANVAS_SIZE - PIECE_SIZE - margin * 2);
            piece.y = margin + Math.random() * (CANVAS_SIZE - PIECE_SIZE - margin * 2);
        }
        winMessage.classList.add('hidden');
    }

    // --- Draw everything ---
    function draw() {
        ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        // Draw board grid (target slots)
        ctx.strokeStyle = '#334';
        ctx.lineWidth = 1;
        for (let row = 0; row < GRID; row++) {
            for (let col = 0; col < GRID; col++) {
                const gx = BOARD_OFFSET_X + col * PIECE_SIZE;
                const gy = BOARD_OFFSET_Y + row * PIECE_SIZE;
                ctx.strokeRect(gx, gy, PIECE_SIZE, PIECE_SIZE);
            }
        }

        // Draw pieces (dragging piece last so it's on top)
        const sortedPieces = [...pieces].sort((a, b) => {
            if (a === draggingPiece) return 1;
            if (b === draggingPiece) return -1;
            return 0;
        });

        for (const piece of sortedPieces) {
            drawPiece(piece);
        }
    }

    function drawPiece(piece) {
        const img = sourceImage;
        if (!img) return;

        const { row, col, x, y } = piece;
        const s = PIECE_SIZE;

        ctx.save();

        // Build clip path
        buildPiecePath(piece);
        ctx.clip();

        // Draw the portion of the image for this piece
        // Source rect from image
        const sx = col * (img.width / GRID);
        const sy = row * (img.height / GRID);
        const sw = img.width / GRID;
        const sh = img.height / GRID;

        ctx.drawImage(img, sx, sy, sw, sh, x, y, s, s);

        ctx.restore();

        // Draw piece outline
        ctx.save();
        buildPiecePath(piece);
        ctx.strokeStyle = piece.locked ? '#0f0' : (piece === draggingPiece ? '#fff' : '#888');
        ctx.lineWidth = piece === draggingPiece ? 3 : 2;
        ctx.stroke();
        ctx.restore();

        // Shadow for dragging piece
        if (piece === draggingPiece) {
            ctx.save();
            buildPiecePath(piece);
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 15;
            ctx.shadowOffsetX = 5;
            ctx.shadowOffsetY = 5;
            ctx.strokeStyle = 'transparent';
            ctx.stroke();
            ctx.restore();
        }
    }

    // --- Hit test: is point inside a piece? ---
    function getPieceAt(px, py) {
        // Check in reverse order (top pieces first)
        for (let i = pieces.length - 1; i >= 0; i--) {
            const piece = pieces[i];
            if (piece.locked) continue;

            const margin = TAB_SIZE;
            if (
                px >= piece.x - margin &&
                px <= piece.x + PIECE_SIZE + margin &&
                py >= piece.y - margin &&
                py <= piece.y + PIECE_SIZE + margin
            ) {
                return piece;
            }
        }
        return null;
    }

    // --- Snap check ---
    function trySnap(piece) {
        const dx = Math.abs(piece.x - piece.targetX);
        const dy = Math.abs(piece.y - piece.targetY);

        if (dx < SNAP_DISTANCE && dy < SNAP_DISTANCE) {
            piece.x = piece.targetX;
            piece.y = piece.targetY;
            piece.locked = true;
            checkWin();
        }
    }

    // --- Win check ---
    function checkWin() {
        if (pieces.every(p => p.locked)) {
            winMessage.classList.remove('hidden');
        }
    }

    // --- Input handlers ---
    function getCanvasPos(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        let clientX, clientY;
        if (e.touches) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }

    function onPointerDown(e) {
        e.preventDefault();
        const pos = getCanvasPos(e);
        const piece = getPieceAt(pos.x, pos.y);

        if (piece) {
            draggingPiece = piece;
            dragOffsetX = pos.x - piece.x;
            dragOffsetY = pos.y - piece.y;

            // Move piece to end of array so it renders on top
            const idx = pieces.indexOf(piece);
            pieces.splice(idx, 1);
            pieces.push(piece);

            draw();
        }
    }

    function onPointerMove(e) {
        e.preventDefault();
        if (!draggingPiece) return;

        const pos = getCanvasPos(e);
        draggingPiece.x = pos.x - dragOffsetX;
        draggingPiece.y = pos.y - dragOffsetY;
        draw();
    }

    function onPointerUp(e) {
        e.preventDefault();
        if (!draggingPiece) return;

        trySnap(draggingPiece);
        draggingPiece = null;
        draw();
    }

    // Mouse events
    canvas.addEventListener('mousedown', onPointerDown);
    canvas.addEventListener('mousemove', onPointerMove);
    canvas.addEventListener('mouseup', onPointerUp);
    canvas.addEventListener('mouseleave', onPointerUp);

    // Touch events
    canvas.addEventListener('touchstart', onPointerDown, { passive: false });
    canvas.addEventListener('touchmove', onPointerMove, { passive: false });
    canvas.addEventListener('touchend', onPointerUp);
    canvas.addEventListener('touchcancel', onPointerUp);

    // --- New Game ---
    newGameBtn.addEventListener('click', () => {
        generateEdges();
        createPieces();
        shufflePieces();
        draw();
    });

    // --- Load image from file ---
    function loadImageFile(file) {
        if (!file || !file.type.startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                const offscreen = document.createElement('canvas');
                offscreen.width = BOARD_SIZE;
                offscreen.height = BOARD_SIZE;
                const octx = offscreen.getContext('2d');

                // Cover fit: crop to square
                const size = Math.min(img.width, img.height);
                const sx = (img.width - size) / 2;
                const sy = (img.height - size) / 2;
                octx.drawImage(img, sx, sy, size, size, 0, 0, BOARD_SIZE, BOARD_SIZE);

                sourceImage = offscreen;
                generateEdges();
                createPieces();
                shufflePieces();
                draw();
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    // File input
    imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) loadImageFile(file);
    });

    // Drag-and-drop image onto puzzle
    const dropZone = document.getElementById('dropZone');
    const dropOverlay = document.getElementById('dropOverlay');

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropOverlay.classList.remove('hidden');
    });

    dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dropOverlay.classList.add('hidden');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropOverlay.classList.add('hidden');
        const file = e.dataTransfer.files[0];
        if (file) loadImageFile(file);
    });

    // --- Load an image from URL and start the game ---
    function loadImageURL(url) {
        const img = new Image();
        img.onload = () => {
            const offscreen = document.createElement('canvas');
            offscreen.width = BOARD_SIZE;
            offscreen.height = BOARD_SIZE;
            const octx = offscreen.getContext('2d');

            // Cover fit: crop to square
            const size = Math.min(img.width, img.height);
            const sx = (img.width - size) / 2;
            const sy = (img.height - size) / 2;
            octx.drawImage(img, sx, sy, size, size, 0, 0, BOARD_SIZE, BOARD_SIZE);

            sourceImage = offscreen;
            generateEdges();
            createPieces();
            shufflePieces();
            draw();
        };
        img.onerror = () => {
            // Fallback to generated image if default.png fails to load
            sourceImage = createDefaultImage();
            generateEdges();
            createPieces();
            shufflePieces();
            draw();
        };
        img.src = url;
    }

    // --- Initialize ---
    loadImageURL('images/default.png');
})();
