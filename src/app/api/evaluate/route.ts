import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

// 加载配置
async function loadConfig() {
  const homeDir = os.homedir();
  const configPaths = [
    path.join(process.cwd(), '.z-ai-config'),
    path.join(homeDir, '.z-ai-config'),
    '/etc/.z-ai-config'
  ];
  for (const filePath of configPaths) {
    try {
      const configStr = await fs.readFile(filePath, 'utf-8');
      const config = JSON.parse(configStr);
      if (config.baseUrl && config.apiKey) {
        return config;
      }
    } catch {
      // Continue to next path
    }
  }
  throw new Error('Configuration file not found');
}

// 图片分类提示词
const CLASSIFICATION_PROMPT = `请分析这张图片，判断其类型。请严格按照以下JSON格式返回结果（不要包含任何其他文字，不要使用markdown代码块）：

{"category": "<类型>", "confidence": <0-1之间的数字>, "description": "<简短描述>"}

类型只能是以下之一：
- packaging_design: 包装设计作品（产品包装盒、袋子、瓶子等包装设计）
- product_label: 产品标签设计（食品标签、酒标、化妆品标签等）
- photograph: 摄影照片（人物照、风景照、纪实摄影等）
- artwork: 艺术作品（插画、绘画、数字艺术等）
- other: 其他类型

只返回JSON，不要有任何其他文字或符号。`;

// 包装设计评价提示词
const PACKAGING_EVALUATION_PROMPT = `你是一位专业的包装设计美学评价专家。请对提供的包装设计或标签设计图像进行全面的计算美学评价。

请严格按照以下JSON格式返回评价结果（不要包含任何其他文字，不要使用markdown代码块）：

{"colorHarmony": <0-100的数字>, "compositionBalance": <0-100的数字>, "visualHierarchy": <0-100的数字>, "brandIdentity": <0-100的数字>, "informationClarity": <0-100的数字>, "creativityScore": <0-100的数字>, "overallScore": <0-100的数字>, "strengths": "<优点分析>", "improvements": "<改进建议>", "detailedAnalysis": "<详细分析报告>"}

评价标准：
1. colorHarmony: 色彩搭配的和谐程度
2. compositionBalance: 构图的平衡感
3. visualHierarchy: 视觉层次感
4. brandIdentity: 品牌识别度
5. informationClarity: 信息清晰度
6. creativityScore: 创意新颖度

只返回JSON，不要有任何其他文字。`;

// 摄影作品评价提示词
const PHOTOGRAPH_EVALUATION_PROMPT = `你是一位专业的摄影美学评价专家。请对提供的摄影作品进行全面的计算美学评价。

请严格按照以下JSON格式返回评价结果（不要包含任何其他文字，不要使用markdown代码块）：

{"composition": <0-100的数字>, "lighting": <0-100的数字>, "colorTone": <0-100的数字>, "subjectFocus": <0-100的数字>, "emotionalImpact": <0-100的数字>, "technicalQuality": <0-100的数字>, "overallScore": <0-100的数字>, "strengths": "<优点分析>", "improvements": "<改进建议>", "detailedAnalysis": "<详细分析报告>"}

评价标准：
1. composition: 构图质量
2. lighting: 光线运用
3. colorTone: 色调氛围
4. subjectFocus: 主体突出
5. emotionalImpact: 情感冲击
6. technicalQuality: 技术质量

只返回JSON，不要有任何其他文字。`;

// 艺术作品评价提示词
const ARTWORK_EVALUATION_PROMPT = `你是一位专业的艺术美学评价专家。请对提供的艺术作品进行全面的计算美学评价。

请严格按照以下JSON格式返回评价结果（不要包含任何其他文字，不要使用markdown代码块）：

{"composition": <0-100的数字>, "lighting": <0-100的数字>, "colorTone": <0-100的数字>, "subjectFocus": <0-100的数字>, "emotionalImpact": <0-100的数字>, "technicalQuality": <0-100的数字>, "overallScore": <0-100的数字>, "strengths": "<优点分析>", "improvements": "<改进建议>", "detailedAnalysis": "<详细分析报告>"}

只返回JSON，不要有任何其他文字。`;

// 分类结果接口
interface ClassificationResult {
  category: 'packaging_design' | 'product_label' | 'photograph' | 'artwork' | 'other';
  confidence: number;
  description: string;
}

// 评价结果接口
interface EvaluationResult {
  colorHarmony?: number;
  compositionBalance?: number;
  visualHierarchy?: number;
  brandIdentity?: number;
  informationClarity?: number;
  creativityScore?: number;
  composition?: number;
  lighting?: number;
  colorTone?: number;
  subjectFocus?: number;
  emotionalImpact?: number;
  technicalQuality?: number;
  overallScore: number;
  strengths: string;
  improvements: string;
  detailedAnalysis: string;
}

// 安全解析JSON
function safeParseJSON(content: string): unknown {
  try {
    return JSON.parse(content);
  } catch {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

// 调用智谱 Vision API
async function callVisionAPI(
  apiKey: string, 
  baseUrl: string, 
  imageUrl: string, 
  prompt: string
): Promise<string> {
  const url = `${baseUrl}/chat/completions`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'glm-4v-flash',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageUrl } }
          ]
        }
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API request failed with status ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
}

// 分类图片
async function classifyImage(
  apiKey: string, 
  baseUrl: string, 
  imageUrl: string
): Promise<ClassificationResult> {
  const content = await callVisionAPI(apiKey, baseUrl, imageUrl, CLASSIFICATION_PROMPT);
  
  if (!content) {
    throw new Error('分类失败：无法获取AI响应');
  }

  const result = safeParseJSON(content) as Record<string, unknown> | null;
  if (!result) {
    console.error('分类JSON解析失败，原始内容:', content);
    return {
      category: 'other',
      confidence: 0.5,
      description: '无法准确分类图片类型'
    };
  }

  const validCategories = ['packaging_design', 'product_label', 'photograph', 'artwork', 'other'];
  if (!validCategories.includes(result.category as string)) {
    result.category = 'other';
  }

  return {
    category: result.category as string,
    confidence: Math.max(0, Math.min(1, (result.confidence as number) || 0.5)),
    description: (result.description as string) || '图片内容'
  };
}

// 根据分类获取评价提示词
function getEvaluationPrompt(category: string): string {
  switch (category) {
    case 'packaging_design':
    case 'product_label':
      return PACKAGING_EVALUATION_PROMPT;
    case 'photograph':
      return PHOTOGRAPH_EVALUATION_PROMPT;
    case 'artwork':
      return ARTWORK_EVALUATION_PROMPT;
    default:
      return PHOTOGRAPH_EVALUATION_PROMPT;
  }
}

// 获取评价类型
function getEvaluationType(category: string): string {
  switch (category) {
    case 'packaging_design':
    case 'product_label':
      return 'packaging';
    case 'photograph':
      return 'photograph';
    case 'artwork':
      return 'artwork';
    default:
      return 'photograph';
  }
}

// 验证评分范围
const validateScore = (score: number | undefined): number | null => {
  if (score === undefined || score === null || isNaN(score)) return null;
  return Math.max(0, Math.min(100, score));
};

// 获取分类标签
function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    packaging_design: '包装设计',
    product_label: '产品标签',
    photograph: '摄影照片',
    artwork: '艺术作品',
    other: '其他类型'
  };
  return labels[category] || '未知类型';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { image, imageName, packagingOnly } = body;

    if (!image) {
      return NextResponse.json(
        { error: '请提供图片数据', errorType: 'NO_IMAGE' },
        { status: 400 }
      );
    }

    // 准备图片URL
    let imageUrl = image;
    if (!image.startsWith('http') && !image.startsWith('data:')) {
      imageUrl = `data:image/jpeg;base64,${image}`;
    }

    // 加载配置
    let config;
    try {
      config = await loadConfig();
    } catch {
      return NextResponse.json(
        { 
          error: 'AI服务配置错误，请检查配置文件。',
          errorType: 'SERVICE_UNAVAILABLE',
          details: '配置文件 .z-ai-config 未找到'
        },
        { status: 503 }
      );
    }

    const { apiKey, baseUrl } = config;

    // 第一步：图片分类
    let classification: ClassificationResult;
    try {
      classification = await classifyImage(apiKey, baseUrl, imageUrl);
    } catch (classifyError: unknown) {
      const errorMsg = classifyError instanceof Error ? classifyError.message : '未知错误';
      console.error('分类错误:', classifyError);
      
      if (errorMsg.includes('401') || errorMsg.includes('authentication') || errorMsg.includes('apiKey')) {
        return NextResponse.json(
          { 
            error: 'AI服务认证失败，请检查API Key是否正确。',
            errorType: 'AUTH_ERROR',
            details: errorMsg
          },
          { status: 503 }
        );
      }
      
      classification = {
        category: 'other',
        confidence: 0.5,
        description: '由于服务暂时不可用，无法自动识别图片类型'
      };
    }
    
    // 如果开启了"仅包装设计"模式，检查分类结果
    if (packagingOnly) {
      if (classification.category !== 'packaging_design' && classification.category !== 'product_label') {
        return NextResponse.json({
          success: false,
          errorType: 'NOT_PACKAGING',
          classification: {
            category: classification.category,
            confidence: classification.confidence,
            description: classification.description
          },
          message: `检测到这是一张「${getCategoryLabel(classification.category)}」，不是包装设计类图片。请上传包装设计或产品标签图片进行评价。`
        });
      }
    }

    // 第二步：根据分类选择评价提示词
    const evaluationPrompt = getEvaluationPrompt(classification.category);
    const evaluationType = getEvaluationType(classification.category);

    // 第三步：进行美学评价
    let content: string;
    try {
      content = await callVisionAPI(apiKey, baseUrl, imageUrl, evaluationPrompt);
    } catch (evalError: unknown) {
      const errorMsg = evalError instanceof Error ? evalError.message : '未知错误';
      console.error('评价错误:', evalError);
      
      if (errorMsg.includes('401') || errorMsg.includes('authentication')) {
        return NextResponse.json(
          { 
            error: 'AI服务认证失败，请检查API Key是否正确。',
            errorType: 'AUTH_ERROR',
            details: errorMsg
          },
          { status: 503 }
        );
      }
      
      return NextResponse.json(
        { error: '评价失败，请重试', errorType: 'EVALUATION_ERROR', details: errorMsg },
        { status: 500 }
      );
    }
    
    if (!content) {
      return NextResponse.json(
        { error: '评价失败，AI未返回结果', errorType: 'NO_RESPONSE' },
        { status: 500 }
      );
    }

    // 解析评价结果
    const evaluationData = safeParseJSON(content) as Record<string, unknown> | null;
    if (!evaluationData) {
      console.error('评价JSON解析失败，原始内容:', content);
      return NextResponse.json(
        { error: '评价结果解析失败，请重试', errorType: 'PARSE_ERROR' },
        { status: 500 }
      );
    }

    // 构建评价结果
    const evaluation: EvaluationResult = {
      overallScore: validateScore(evaluationData.overallScore as number) || 0,
      strengths: (evaluationData.strengths as string) || '无法分析',
      improvements: (evaluationData.improvements as string) || '无法分析',
      detailedAnalysis: (evaluationData.detailedAnalysis as string) || '无法分析'
    };

    // 根据评价类型添加不同的评分字段
    if (evaluationType === 'packaging') {
      evaluation.colorHarmony = validateScore(evaluationData.colorHarmony as number) || 0;
      evaluation.compositionBalance = validateScore(evaluationData.compositionBalance as number) || 0;
      evaluation.visualHierarchy = validateScore(evaluationData.visualHierarchy as number) || 0;
      evaluation.brandIdentity = validateScore(evaluationData.brandIdentity as number) || 0;
      evaluation.informationClarity = validateScore(evaluationData.informationClarity as number) || 0;
      evaluation.creativityScore = validateScore(evaluationData.creativityScore as number) || 0;
    } else {
      evaluation.composition = validateScore(evaluationData.composition as number) || 0;
      evaluation.lighting = validateScore(evaluationData.lighting as number) || 0;
      evaluation.colorTone = validateScore(evaluationData.colorTone as number) || 0;
      evaluation.subjectFocus = validateScore(evaluationData.subjectFocus as number) || 0;
      evaluation.emotionalImpact = validateScore(evaluationData.emotionalImpact as number) || 0;
      evaluation.technicalQuality = validateScore(evaluationData.technicalQuality as number) || 0;
    }

    // 保存到数据库
    const savedEvaluation = await db.aestheticEvaluation.create({
      data: {
        imageUrl: image.length > 500 ? image.substring(0, 500) + '...' : image,
        imageName: imageName || null,
        category: classification.category,
        categoryConfidence: classification.confidence,
        categoryDescription: classification.description,
        evaluationType: evaluationType,
        colorHarmony: evaluation.colorHarmony ?? null,
        compositionBalance: evaluation.compositionBalance ?? null,
        visualHierarchy: evaluation.visualHierarchy ?? null,
        brandIdentity: evaluation.brandIdentity ?? null,
        informationClarity: evaluation.informationClarity ?? null,
        creativityScore: evaluation.creativityScore ?? null,
        composition: evaluation.composition ?? null,
        lighting: evaluation.lighting ?? null,
        colorTone: evaluation.colorTone ?? null,
        subjectFocus: evaluation.subjectFocus ?? null,
        emotionalImpact: evaluation.emotionalImpact ?? null,
        technicalQuality: evaluation.technicalQuality ?? null,
        overallScore: evaluation.overallScore,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        detailedAnalysis: evaluation.detailedAnalysis
      }
    });

    return NextResponse.json({
      success: true,
      classification: {
        category: classification.category,
        confidence: classification.confidence,
        description: classification.description,
        evaluationType: evaluationType
      },
      evaluation: {
        id: savedEvaluation.id,
        ...evaluation,
        createdAt: savedEvaluation.createdAt
      }
    });

  } catch (error) {
    console.error('评价错误:', error);
    const errorMsg = error instanceof Error ? error.message : '未知错误';
    return NextResponse.json(
      { error: '服务器错误，请稍后重试', errorType: 'SERVER_ERROR', details: errorMsg },
      { status: 500 }
    );
  }
}

// 获取历史记录
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');
    
    const evaluations = await db.aestheticEvaluation.findMany({
      take: limit,
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({
      success: true,
      evaluations
    });
  } catch (error) {
    console.error('获取历史记录错误:', error);
    return NextResponse.json(
      { error: '获取历史记录失败', evaluations: [] },
      { status: 500 }
    );
  }
}
