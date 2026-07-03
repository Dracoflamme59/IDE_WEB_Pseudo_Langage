import { Lexer } from "./src/lexer.js";
import { Parser } from "./src/parser.js";
import { Interpreter } from "./src/interpreter.js";
import fs from "fs";
import readline from "readline";

// Création d'une interface readline pour la saisie utilisateur
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Fonction pour poser une question à l'utilisateur et attendre sa réponse
function ask(question) {
    return new Promise(resolve => {
        rl.question(question, answer => resolve(answer));
    });
}

// Lire le code source depuis un fichier
const code = fs.readFileSync("C:/Users/benja/Documents/Semestre 2/Projet Stage/Projet/test.pseudo", "utf8");

// Etape 1: Lexer
const lexer = new Lexer(code);
const tokens = lexer.tokenize();

// Etape 2: Parser
const parser = new Parser(tokens);
const ast = parser.parse();

// Etape 3: Interpreter
const interpreter = new Interpreter(
    async() => {
        const answer = await ask("");
        return answer;
    },
    (msg) => console.log(msg)
);

// Run interpreter
(async() => {
    await interpreter.run(ast);
    rl.close();
})();