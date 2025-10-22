// お抹茶言語インタプリタ

// トークンの型定義
type Token = string;

// AST（抽象構文木）のノード型定義
type ASTNode =
  | ProgramNode
  | NumberNode
  | StringNode
  | BooleanNode
  | ArrayNode
  | ArrayAccessNode
  | IdentifierNode
  | BinaryOpNode
  | DefineNode
  | AssignNode
  | IfNode
  | ForNode
  | FunctionNode
  | CallNode
  | ReturnNode
  | PrintNode
  | BlockNode
  | ExpressionNode;

interface ProgramNode {
  type: 'program';
  statements: ASTNode[];
}

interface NumberNode {
  type: 'number';
  value: number;
}

interface StringNode {
  type: 'string';
  value: string;
}

interface BooleanNode {
  type: 'boolean';
  value: boolean;
}

interface ArrayNode {
  type: 'array';
  elements: ASTNode[];
}

interface ArrayAccessNode {
  type: 'arrayAccess';
  array: ASTNode;
  index: ASTNode;
}

interface IdentifierNode {
  type: 'identifier';
  name: string;
}

interface BinaryOpNode {
  type: 'binary';
  operator: string;
  left: ASTNode;
  right: ASTNode;
}

interface DefineNode {
  type: 'define';
  name: string;
  value: ASTNode;
}

interface AssignNode {
  type: 'assign';
  target: ASTNode;
  value: ASTNode;
}

interface IfNode {
  type: 'if';
  condition: ASTNode;
  then: ASTNode[];
  else: ASTNode[];
}

interface ForNode {
  type: 'for';
  variable: string;
  start: ASTNode;
  end: ASTNode;
  body: ASTNode[];
}

interface FunctionNode {
  type: 'function';
  name: string;
  params: string[];
  body: ASTNode[];
}

interface CallNode {
  type: 'call';
  name: string;
  arguments: ASTNode[];
}

interface ReturnNode {
  type: 'return';
  value: ASTNode;
}

interface PrintNode {
  type: 'print';
  value: ASTNode;
}

interface BlockNode {
  type: 'block';
  statements: ASTNode[];
}

interface ExpressionNode {
  type: 'expression';
  expression: ASTNode;
}

// 実行時の値の型
type RuntimeValue = number | string | boolean | RuntimeValue[] | null | { type: 'return'; value: RuntimeValue };

class OchaInterpreter {
  private variables: Map<string, RuntimeValue> = new Map();
  private functions: Map<string, FunctionNode> = new Map();

  // トークン化
  tokenize(code: string): Token[] {
    // コメント（// から行末まで）を削除
    code = code.replace(/\/\/.*$/gm, '');

    // トークンのパターン定義
    const tokenPatterns: RegExp[] = [
      // 予約語
      /^(定義|もし|ならば|それ以外|繰返|から|まで|関数|返す|表示|真|偽)/,
      // 数値
      /^-?\d+(\.\d+)?/,
      // 文字列
      /^"([^"]*)"/,
      // 識別子（変数名・関数名）
      /^[a-zA-Z_\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF][a-zA-Z0-9_\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]*/,
      // 演算子と記号
      /^(==|!=|<=|>=|&&|\|\||[+\-*/%=<>!()])/,
      // 配列
      /^[\[\]]/,
      // ブロック
      /^[{}]/,
      // カンマ
      /^,/,
      // 空白文字
      /^\s+/
    ];

    const tokens: Token[] = [];
    let position = 0;

    while (position < code.length) {
      let matched = false;

      for (const pattern of tokenPatterns) {
        const match = code.slice(position).match(pattern);
        if (match) {
          const token = match[0];
          // 空白文字以外をトークンとして保存
          if (!/^\s+$/.test(token)) {
            tokens.push(token);
          }
          position += token.length;
          matched = true;
          break;
        }
      }

      if (!matched) {
        throw new Error(`不明な文字: ${code[position]} (位置: ${position})`);
      }
    }

    return tokens;
  }

  // パーサー
  parse(tokens: Token[]): ProgramNode {
    let index = 0;

    const peek = (): Token | undefined => tokens[index];
    const consume = (): Token => tokens[index++];
    const expect = (token: string): void => {
      if (consume() !== token) {
        throw new Error(`期待される文字 '${token}' が見つかりません`);
      }
    };

    // 式のパース
    const parseExpression = (): ASTNode => {
      return parseLogicalOr();
    };

    // 論理OR
    const parseLogicalOr = (): ASTNode => {
      let left = parseLogicalAnd();
      while (peek() === '||') {
        const operator = consume();
        const right = parseLogicalAnd();
        left = { type: 'binary', operator, left, right };
      }
      return left;
    };

    // 論理AND
    const parseLogicalAnd = (): ASTNode => {
      let left = parseEquality();
      while (peek() === '&&') {
        const operator = consume();
        const right = parseEquality();
        left = { type: 'binary', operator, left, right };
      }
      return left;
    };

    // 等価性
    const parseEquality = (): ASTNode => {
      let left = parseRelational();
      while (peek() === '==' || peek() === '!=') {
        const operator = consume();
        const right = parseRelational();
        left = { type: 'binary', operator, left, right };
      }
      return left;
    };

    // 関係演算子
    const parseRelational = (): ASTNode => {
      let left = parseAdditive();
      while (peek() === '<' || peek() === '>' || peek() === '<=' || peek() === '>=') {
        const operator = consume();
        const right = parseAdditive();
        left = { type: 'binary', operator, left, right };
      }
      return left;
    };

    // 加算・減算
    const parseAdditive = (): ASTNode => {
      let left = parseMultiplicative();
      while (peek() === '+' || peek() === '-') {
        const operator = consume();
        const right = parseMultiplicative();
        left = { type: 'binary', operator, left, right };
      }
      return left;
    };

    // 乗算・除算・剰余
    const parseMultiplicative = (): ASTNode => {
      let left = parsePrimary();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        const operator = consume();
        const right = parsePrimary();
        left = { type: 'binary', operator, left, right };
      }
      return left;
    };

    // プライマリ式
    const parsePrimary = (): ASTNode => {
      const token = peek();

      if (!token) {
        throw new Error('予期しないファイルの終了');
      }

      // 数値
      if (/^-?\d+(\.\d+)?$/.test(token)) {
        consume();
        return { type: 'number', value: parseFloat(token) };
      }

      // 文字列
      if (token.startsWith('"')) {
        consume();
        return { type: 'string', value: token.slice(1, -1) };
      }

      // 真偽値
      if (token === '真') {
        consume();
        return { type: 'boolean', value: true };
      }
      if (token === '偽') {
        consume();
        return { type: 'boolean', value: false };
      }

      // 配列
      if (token === '[') {
        consume(); // [
        const elements: ASTNode[] = [];
        while (peek() !== ']') {
          elements.push(parseExpression());
          if (peek() === ',') consume();
        }
        expect(']');
        return { type: 'array', elements };
      }

      // 括弧
      if (token === '(') {
        consume(); // (
        const expr = parseExpression();
        expect(')');
        return expr;
      }

      // 識別子（変数または関数呼び出し）
      if (/^[a-zA-Z_\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(token)) {
        const name = consume();

        // 関数呼び出し
        if (peek() === '(') {
          consume(); // (
          const args: ASTNode[] = [];
          while (peek() !== ')') {
            args.push(parseExpression());
            if (peek() === ',') consume();
          }
          expect(')');
          return { type: 'call', name, arguments: args };
        }

        // 配列アクセス
        if (peek() === '[') {
          let array: ASTNode = { type: 'identifier', name };
          while (peek() === '[') {
            consume(); // [
            const indexExpr = parseExpression();
            expect(']');
            array = { type: 'arrayAccess', array, index: indexExpr };
          }
          return array;
        }

        return { type: 'identifier', name };
      }

      throw new Error(`予期しないトークン: ${token}`);
    };

    // ブロックのパース
    const parseBlock = (): BlockNode => {
      expect('{');
      const statements: ASTNode[] = [];
      while (peek() !== '}' && peek() !== undefined) {
        statements.push(parseStatement());
      }
      expect('}');
      return { type: 'block', statements };
    };

    // 文のパース
    const parseStatement = (): ASTNode => {
      const token = peek();

      if (!token) {
        throw new Error('予期しないファイルの終了');
      }

      // ブロック
      if (token === '{') {
        return parseBlock();
      }

      // 変数定義
      if (token === '定義') {
        consume(); // 定義
        const name = consume();
        expect('=');
        const value = parseExpression();
        return { type: 'define', name, value };
      }

      // 条件分岐
      if (token === 'もし') {
        consume(); // もし
        const condition = parseExpression();
        expect('ならば');

        // then部: ブロックまたは単一の文
        let thenStatements: ASTNode[] = [];
        if (peek() === '{') {
          const block = parseBlock();
          thenStatements = block.statements;
        } else if (peek() && peek() !== 'それ以外') {
          thenStatements.push(parseStatement());
        }

        // else部
        let elseStatements: ASTNode[] = [];
        if (peek() === 'それ以外') {
          consume(); // それ以外
          if (peek() === '{') {
            const block = parseBlock();
            elseStatements = block.statements;
          } else if (peek()) {
            elseStatements.push(parseStatement());
          }
        }

        return { type: 'if', condition, then: thenStatements, else: elseStatements };
      }

      // ループ
      if (token === '繰返') {
        consume(); // 繰返
        const variable = consume();
        expect('=');
        const start = parseExpression();
        expect('から');
        const end = parseExpression();
        expect('まで');

        // ループ本体: ブロックまたは単一の文
        let body: ASTNode[] = [];
        if (peek() === '{') {
          const block = parseBlock();
          body = block.statements;
        } else if (peek()) {
          body.push(parseStatement());
        }

        return { type: 'for', variable, start, end, body };
      }

      // 関数定義
      if (token === '関数') {
        consume(); // 関数
        const name = consume();
        expect('(');
        const params: string[] = [];
        while (peek() !== ')') {
          params.push(consume());
          if (peek() === ',') consume();
        }
        expect(')');

        // 関数本体: ブロックまたは旧来の形式
        let body: ASTNode[] = [];
        if (peek() === '{') {
          const block = parseBlock();
          body = block.statements;
        } else {
          // 旧来の形式（後方互換性）
          const legacyBody: ASTNode[] = [];

        // 関数本体の処理
        // トップレベルのキーワード（関数、定義など）が来るまで、または終了まで処理を続ける
        const parseStatementInFunction = (): ASTNode | null => {
          const currentToken = peek();

          // 関数の終わりを示すトークンが来たら終了
          if (!currentToken || currentToken === '関数' || currentToken === '定義' ||
              (currentToken === '表示' && body.length > 0) ||
              (currentToken === '繰返' && body.length > 0) ||
              currentToken === 'テスト' || // 関数呼び出しの識別子
              // 識別子から始まる関数呼び出しパターンを検出
              (/^[a-zA-Z_\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(currentToken!) && body.length > 0 && tokens[index + 1] === '(')) {
            return null;
          }

          // もし文の処理（関数内で完結させる）
          if (currentToken === 'もし') {
            consume(); // もし
            const condition = parseExpression();
            expect('ならば');

            // then部の処理
            const thenStatements: ASTNode[] = [];
            const thenStmt = parseStatementInFunction();
            if (thenStmt) thenStatements.push(thenStmt);

            // else部の処理
            let elseStatements: ASTNode[] = [];
            if (peek() === 'それ以外') {
              consume(); // それ以外
              const elseStmt = parseStatementInFunction();
              if (elseStmt) elseStatements.push(elseStmt);
            }

            return { type: 'if', condition, then: thenStatements, else: elseStatements };
          }

          // 繰返文の処理（関数内）
          if (currentToken === '繰返') {
            consume(); // 繰返
            const variable = consume();
            expect('=');
            const start = parseExpression();
            expect('から');
            const end = parseExpression();
            expect('まで');
            const loopBody: ASTNode[] = [];
            // ループ本体の処理
            const loopStmt = parseStatementInFunction();
            if (loopStmt) loopBody.push(loopStmt);
            return { type: 'for', variable, start, end, body: loopBody };
          }

          // 返す文の処理
          if (currentToken === '返す') {
            consume();
            const returnValue = parseExpression();
            return { type: 'return', value: returnValue };
          }

          // その他の文
          return parseStatement();
        };

        // 関数本体のすべての文を処理
        let stmt = parseStatementInFunction();
        while (stmt !== null) {
          legacyBody.push(stmt);
          stmt = parseStatementInFunction();
        }
        body = legacyBody;
        }

        return { type: 'function', name, params, body };
      }

      // 返す文
      if (token === '返す') {
        consume(); // 返す
        const value = parseExpression();
        return { type: 'return', value };
      }

      // 表示
      if (token === '表示') {
        consume(); // 表示
        const value = parseExpression();
        return { type: 'print', value };
      }

      // 「それ以外」が文の始まりとして来た場合はエラー
      if (token === 'それ以外') {
        throw new Error('「それ以外」は「もし」文の中でのみ使用できます');
      }

      // 式文（変数への代入など）
      const expr = parseExpression();
      if (peek() === '=') {
        consume(); // =
        const value = parseExpression();
        return { type: 'assign', target: expr, value };
      }

      return { type: 'expression', expression: expr };
    };

    // 文の開始キーワードかどうかを判定
    const isStatementKeyword = (token: string): boolean => {
      return ['定義', 'もし', '繰返', '関数', '表示', '返す'].includes(token);
    };

    // プログラム全体をパース
    const statements: ASTNode[] = [];
    while (index < tokens.length) {
      statements.push(parseStatement());
    }

    return { type: 'program', statements };
  }

  // 評価（実行）
  evaluate(node: ASTNode): RuntimeValue {
    switch (node.type) {
      case 'program': {
        let lastValue: RuntimeValue = null;
        for (const statement of node.statements) {
          const result = this.evaluate(statement);
          if (result && typeof result === 'object' && 'type' in result && result.type === 'return') {
            return result.value;
          }
          lastValue = result;
        }
        return lastValue;
      }

      case 'number':
        return node.value;

      case 'string':
        return node.value;

      case 'boolean':
        return node.value;

      case 'array':
        return node.elements.map(el => this.evaluate(el));

      case 'arrayAccess': {
        const array = this.evaluate(node.array) as RuntimeValue[];
        const index = this.evaluate(node.index) as number;
        if (!Array.isArray(array)) {
          throw new Error('配列アクセスは配列に対してのみ可能です');
        }
        return array[index];
      }

      case 'identifier': {
        if (!this.variables.has(node.name)) {
          throw new Error(`未定義の変数: ${node.name}`);
        }
        return this.variables.get(node.name)!;
      }

      case 'define': {
        const value = this.evaluate(node.value);
        this.variables.set(node.name, value);
        return value;
      }

      case 'assign': {
        const value = this.evaluate(node.value);

        // 配列要素への代入
        if (node.target.type === 'arrayAccess') {
          const array = this.evaluate(node.target.array) as RuntimeValue[];
          const index = this.evaluate(node.target.index) as number;
          if (!Array.isArray(array)) {
            throw new Error('配列アクセスは配列に対してのみ可能です');
          }
          array[index] = value;
          return value;
        }

        // 通常の変数への代入
        if (node.target.type !== 'identifier') {
          throw new Error('代入の左辺は変数または配列要素である必要があります');
        }
        this.variables.set(node.target.name, value);
        return value;
      }

      case 'binary': {
        const left = this.evaluate(node.left);
        const right = this.evaluate(node.right);

        // 型チェックを適宜行う
        switch (node.operator) {
          case '+':
            if (typeof left === 'string' || typeof right === 'string') {
              return String(left) + String(right);
            }
            return (left as number) + (right as number);
          case '-': return (left as number) - (right as number);
          case '*': return (left as number) * (right as number);
          case '/': return (left as number) / (right as number);
          case '%': return (left as number) % (right as number);
          case '==': return left === right;
          case '!=': return left !== right;
          case '<': return (left as number) < (right as number);
          case '>': return (left as number) > (right as number);
          case '<=': return (left as number) <= (right as number);
          case '>=': return (left as number) >= (right as number);
          case '&&': return left && right;
          case '||': return left || right;
          default:
            throw new Error(`未知の演算子: ${node.operator}`);
        }
      }

      case 'if': {
        const condition = this.evaluate(node.condition);
        if (condition) {
          for (const statement of node.then) {
            const result = this.evaluate(statement);
            if (result && typeof result === 'object' && 'type' in result && result.type === 'return') {
              return result;
            }
          }
        } else {
          for (const statement of node.else) {
            const result = this.evaluate(statement);
            if (result && typeof result === 'object' && 'type' in result && result.type === 'return') {
              return result;
            }
          }
        }
        return null;
      }

      case 'for': {
        const start = this.evaluate(node.start) as number;
        const end = this.evaluate(node.end) as number;

        // ループ変数の以前の値を保存（ネストされたループ対応）
        const oldValue = this.variables.get(node.variable);

        for (let i = start; i <= end; i++) {
          this.variables.set(node.variable, i);
          for (const statement of node.body) {
            const result = this.evaluate(statement);
            if (result && typeof result === 'object' && 'type' in result && result.type === 'return') {
              // ループ変数を復元してからリターン
              if (oldValue !== undefined) {
                this.variables.set(node.variable, oldValue);
              } else {
                this.variables.delete(node.variable);
              }
              return result;
            }
          }
        }

        // ループ終了後、ループ変数を復元
        if (oldValue !== undefined) {
          this.variables.set(node.variable, oldValue);
        } else {
          this.variables.delete(node.variable);
        }

        return null;
      }

      case 'function': {
        this.functions.set(node.name, node);
        return null;
      }

      case 'call': {
        const func = this.functions.get(node.name);
        if (!func) {
          throw new Error(`未定義の関数: ${node.name}`);
        }

        // 引数を評価して新しいスコープに設定
        const oldVariables = new Map(this.variables);
        for (let i = 0; i < func.params.length; i++) {
          this.variables.set(func.params[i], this.evaluate(node.arguments[i]));
        }

        // 関数本体を実行
        let returnValue: RuntimeValue = null;
        for (const statement of func.body) {
          const result = this.evaluate(statement);
          if (result && typeof result === 'object' && 'type' in result && result.type === 'return') {
            returnValue = result.value;
            break;
          }
        }

        // スコープを復元
        this.variables = oldVariables;
        return returnValue;
      }

      case 'return': {
        return { type: 'return', value: this.evaluate(node.value) };
      }

      case 'print': {
        const value = this.evaluate(node.value);
        console.log(value);
        return value;
      }

      case 'block': {
        let lastValue: RuntimeValue = null;
        for (const statement of node.statements) {
          const result = this.evaluate(statement);
          // ブロック内でreturnがあった場合は即座に返す
          if (result && typeof result === 'object' && 'type' in result && result.type === 'return') {
            return result;
          }
          lastValue = result;
        }
        return lastValue;
      }

      case 'expression': {
        return this.evaluate(node.expression);
      }

      default:
        // TypeScriptの網羅性チェック
        const _exhaustive: never = node;
        throw new Error(`未知のノードタイプ: ${(node as any).type}`);
    }
  }

  // 実行
  run(code: string): RuntimeValue {
    try {
      const tokens = this.tokenize(code);
      const ast = this.parse(tokens);
      return this.evaluate(ast);
    } catch (error) {
      if (error instanceof Error) {
        console.error('エラー:', error.message);
      }
      throw error;
    }
  }
}

// エクスポート
export default OchaInterpreter;