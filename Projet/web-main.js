import { Lexer } from "./src/lexer.js";
import { Parser } from "./src/parser.js";
import { Interpreter } from "./src/interpreter.js";

let pendingInputResolve = null;

const initialCode = `DEBUT
    VAR x : ENTIER
    ECRIRE "Entrez un nombre : "
    LIRE x
    ECRIRE "Vous avez entré : ", x
FIN
`;

function boot() {
    const editor = document.getElementById("editor");
    const lineNumbers = document.getElementById("line-numbers");
    const syntaxHighlighting = document.getElementById("syntax-highlighting");
    const outputEl = document.getElementById("output");
    const runBtn = document.getElementById("run-btn");
    const inputField = document.getElementById("input-field");
    const sendInputBtn = document.getElementById("send-input");

    if (!editor || !lineNumbers || !syntaxHighlighting || !outputEl || !runBtn || !inputField || !sendInputBtn) {
        throw new Error("Interface HTML incomplète");
    }

    editor.value = initialCode;

    function escapeHtml(value) {
        return value
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;");
    }

    function makeSpan(className, value) {
        return `<span class="${className}">${escapeHtml(value)}</span>`;
    }

    function stripComment(line) {
        const commentIndex = line.indexOf("#");
        return commentIndex >= 0 ? line.slice(0, commentIndex) : line;
    }

    function shouldRequireSemicolon(line) {
        const codePart = stripComment(line).trim();

        if (codePart.length === 0) {
            return false;
        }

        const blockHeaderPrefixes = [
            "DEBUT",
            "SI ",
            "TANTQUE ",
            "POUR ",
            "PROCEDURE ",
            "FONCTION ",
            "STRUCTURE "
        ];

        if (
            codePart === "FIN" ||
            codePart.startsWith("FIN") ||
            codePart === "ALORS" ||
            codePart === "FAIRE" ||
            codePart === "DEBUT" ||
            codePart === "SINON"
        ) {
            return false;
        }

        for (const prefix of blockHeaderPrefixes) {
            if (codePart.startsWith(prefix)) {
                return false;
            }
        }

        if (/^[A-Za-z_][A-Za-z0-9_]*\s*:\s*[A-Za-z_][A-Za-z0-9_\[\].,\s]*$/.test(codePart)) {
            return false;
        }

        return true;
    }

    function renderSyntaxHighlighting() {
        const lines = editor.value.split("\n");
        const tokenPattern = /"(?:[^"\\]|\\.)*"|#.*$|\b(DEBUT|FIN|VAR|SI|ALORS|SINON|FINSI|TANTQUE|FINTANTQUE|POUR|FINPOUR|ECRIRE|LIRE|STRUCTURE|FINSTRUCTURE|FONCTION|FINFONCTION|PROCEDURE|FINPROCEDURE|RETOURNER|TABLEAU|DE|PAS|A|ET|OU|NON|VRAI|FAUX)\b|\b\d+(?:\.\d+)?\b|(<-|<=|>=|<>|\.|\+|-|\*|\/|%|=|<|>|\(|\)|\[|\]|,|:)|\b[A-Za-z_][A-Za-z0-9_]*\b/g;

        const htmlLines = lines.map(line => {
            let lastIndex = 0;
            let rendered = "";
            let match;

            tokenPattern.lastIndex = 0;

            while ((match = tokenPattern.exec(line)) !== null) {
                if (match.index > lastIndex) {
                    rendered += escapeHtml(line.slice(lastIndex, match.index));
                }

                if (match[0].startsWith("#")) {
                    rendered += makeSpan("comment", match[0]);
                    lastIndex = line.length;
                    break;
                }

                if (match[0].startsWith('"')) {
                    rendered += makeSpan("str", match[0]);
                } else if (match[1]) {
                    rendered += makeSpan("kw", match[0]);
                } else if (/^\d/.test(match[0])) {
                    rendered += makeSpan("num", match[0]);
                } else if (/^(<-|<=|>=|<>|\.|\+|-|\*|\/|%|=|<|>|\(|\)|\[|\]|,|:)$/.test(match[0])) {
                    rendered += makeSpan("op", match[0]);
                } else {
                    rendered += makeSpan("id", match[0]);
                }

                lastIndex = tokenPattern.lastIndex;
            }

            if (lastIndex < line.length) {
                rendered += escapeHtml(line.slice(lastIndex));
            }

            return rendered || "&nbsp;";
        });

        syntaxHighlighting.innerHTML = htmlLines.join("\n");
    }

    function updateLineNumbers() {
        const lineCount = editor.value.split("\n").length;
        let numbers = "";

        for (let line = 1; line <= lineCount; line++) {
            numbers += line + "\n";
        }

        lineNumbers.textContent = numbers;
    }

    function syncScroll() {
        lineNumbers.scrollTop = editor.scrollTop;
        syntaxHighlighting.style.transform = `translateY(${-editor.scrollTop}px)`;
    }

    updateLineNumbers();
    renderSyntaxHighlighting();

    function appendOutput(text) {
        outputEl.textContent += text + "\n";
        outputEl.scrollTop = outputEl.scrollHeight;
    }

    async function inputCallback() {
        appendOutput("> (en attente d'entrée)");
        return new Promise(resolve => {
            pendingInputResolve = resolve;
            inputField.focus();
        });
    }

    function outputCallback(msg) {
        appendOutput(String(msg));
    }

    sendInputBtn.addEventListener("click", () => {
        if (!pendingInputResolve) {
            return;
        }

        const value = inputField.value;
        inputField.value = "";
        appendOutput("> " + value);
        pendingInputResolve(value);
        pendingInputResolve = null;
    });

    inputField.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            sendInputBtn.click();
        }
    });

    editor.addEventListener("input", updateLineNumbers);
    editor.addEventListener("input", renderSyntaxHighlighting);
    editor.addEventListener("scroll", syncScroll);

    editor.addEventListener("keydown", event => {
        // Tab -> insert indentation
        if (event.key === "Tab") {
            event.preventDefault();
            const start = editor.selectionStart;
            const end = editor.selectionEnd;
            const indentation = "    ";
            editor.setRangeText(indentation, start, end, "end");
            editor.selectionStart = editor.selectionEnd = start + indentation.length;
            updateLineNumbers();
            renderSyntaxHighlighting();
            return;
        }

        // Entrée -> ajouter un point-virgule si nécessaire
        if (event.key === "Enter" && !event.shiftKey) {
            const pos = editor.selectionStart;
            const value = editor.value;
            const lineStart = value.lastIndexOf('\n', pos - 1) + 1;
            const lineEnd = pos;
            const currentLine = value.slice(lineStart, lineEnd);

            if (shouldRequireSemicolon(currentLine) && !stripComment(currentLine).trim().endsWith(';')) {
                // ajout d'un point-virgule à la fin de la ligne actuelle avant de passer à la nouvelle ligne
                event.preventDefault();
                const insertPos = lineEnd;
                editor.setRangeText(';\n', insertPos, insertPos, 'end');
                const newCursor = insertPos + 2; // after ; and newline
                editor.selectionStart = editor.selectionEnd = newCursor;
                updateLineNumbers();
                renderSyntaxHighlighting();
            }
            // Si la ligne actuelle se termine déjà par un point-virgule, on laisse l'utilisateur passer à la nouvelle ligne normalement
            else {
                setTimeout(() => {
                    updateLineNumbers();
                    renderSyntaxHighlighting();
                    syncScroll();
                }, 0);
            }
            return;
        }
    });

    runBtn.addEventListener("click", async() => {
        outputEl.textContent = "";
        pendingInputResolve = null;

        try {
            const code = editor.value;

            // Verifier que toutes les instructions se terminent par un point-virgule
            const lines = code.split('\n');
            const badLines = [];
            for (let i = 0; i < lines.length; i++) {
                const raw = lines[i];
                if (shouldRequireSemicolon(raw) && !stripComment(raw).trim().endsWith(';')) {
                    badLines.push(i + 1);
                }
            }

            if (badLines.length > 0) {
                appendOutput('[ERREUR] Point-virgule manquant sur les instructions : ' + badLines.join(', '));
                return;
            }
            const lexer = new Lexer(code);
            const tokens = lexer.tokenize();
            const parser = new Parser(tokens);
            const ast = parser.parse();
            const interpreter = new Interpreter(inputCallback, outputCallback);
            await interpreter.run(ast);
        } catch (err) {
            appendOutput("[ERREUR] " + err.message);
            console.error(err);
        }
    });
}

boot();