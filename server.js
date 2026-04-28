import express from 'express';
import multer from 'multer';
import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('画像ファイルのみ対応しています'));
  },
});

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(express.static(join(__dirname, 'public')));

const ANALYSIS_PROMPT = `あなたはプロのインテリアデザイナー兼心理分析士です。この部屋の画像を多角的に分析してください。

以下のJSON形式で厳密に回答してください（マークダウンなし、純粋なJSONのみ）：

{
  "overallScore": 数値(0-100),
  "scoreBreakdown": {
    "cleanliness": 数値(0-100),
    "styleConsistency": 数値(0-100),
    "colorHarmony": 数値(0-100),
    "lighting": 数値(0-100),
    "functionality": 数値(0-100),
    "uniqueness": 数値(0-100)
  },
  "interiorType": {
    "code": "NEST/EDGE/SOUL/BOLD/LOFT/FLOW/CRAFT/ZENのいずれか",
    "name": "タイプ名（例：THE NEST）",
    "tagline": "一言キャッチフレーズ（例：自然と調和する穏やかな巣）",
    "description": "このタイプの詳しい説明（120字程度）"
  },
  "styleBreakdown": [
    { "style": "スタイル名", "percentage": 数値 }
  ],
  "residentAnalysis": {
    "estimatedAge": "推定年齢層（例：30代前半）",
    "personality": ["性格特徴1", "性格特徴2", "性格特徴3", "性格特徴4"],
    "lifestyle": "ライフスタイルの説明（80字程度）",
    "hobbies": ["推定される趣味1", "推定される趣味2", "推定される趣味3"],
    "values": "大切にしている価値観（50字程度）",
    "mbtiHint": "MBTI風の分析コメント（60字程度）"
  },
  "detailAnalysis": {
    "colorPalette": "使用されている色の分析（60字程度）",
    "furniture": "家具の特徴と品質分析（60字程度）",
    "lighting": "照明の特徴と効果（60字程度）",
    "decoration": "装飾品と小物の特徴（60字程度）",
    "atmosphere": "全体的な雰囲気（60字程度）",
    "spaceUsage": "空間の使い方の特徴（60字程度）"
  },
  "improvements": [
    { "priority": "HIGH/MED/LOW", "title": "改善提案タイトル", "description": "具体的な説明（80字程度）", "effect": "期待できる効果（40字程度）" }
  ],
  "compatibleTypes": ["相性の良いタイプコード1", "相性の良いタイプコード2"],
  "catchphrase": "この部屋を一言で表すキャッチフレーズ（25字以内）",
  "funFact": "この部屋から読み取れる面白い発見や意外な特徴（80字程度）"
}

タイプの定義：
- NEST: ナチュラル＆オーガニック。自然素材、植物、温かみのある空間を好む
- EDGE: モダン＆ミニマリスト。無駄を省いた洗練された合理的な空間
- SOUL: クラシック＆エレガント。伝統的で品格ある、時を超えた美しさ
- BOLD: マキシマリスト＆カラフル。個性的で大胆、表現力豊かな空間
- LOFT: インダストリアル＆クリエイティブ。素材感を活かしたクリエイターの空間
- FLOW: コースタル＆リラックス。開放感があり、海や自然をイメージさせる
- CRAFT: ボヘミアン＆エクレクティック。旅や物語を感じる折衷的な空間
- ZEN: ジャパンディ＆禅。余白と静寂の中に美を見出す東洋的な空間

styleBreakdownは3〜5個、合計が100になるようにしてください。
improvementsは3個、優先度はHIGH/MED/LOWで指定してください。`;

app.post('/api/analyze', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '画像ファイルが必要です' });
  }

  const imageBase64 = req.file.buffer.toString('base64');
  const mediaType = req.file.mimetype;

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-7',
      max_tokens: 4000,
      thinking: { type: 'adaptive' },
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: imageBase64 },
          },
          { type: 'text', text: ANALYSIS_PROMPT },
        ],
      }],
    });

    const textContent = response.content.find(b => b.type === 'text');
    if (!textContent) throw new Error('テキストレスポンスがありません');

    let jsonText = textContent.text.trim();
    jsonText = jsonText.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();

    const data = JSON.parse(jsonText);
    res.json(data);
  } catch (error) {
    console.error('分析エラー:', error.message);
    if (error instanceof SyntaxError) {
      res.status(500).json({ error: 'レスポンスの解析に失敗しました。もう一度お試しください。' });
    } else {
      res.status(500).json({ error: '分析中にエラーが発生しました: ' + error.message });
    }
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🏠 Interior Style Lab: http://localhost:${PORT}`);
});
