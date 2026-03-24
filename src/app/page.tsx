'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload,
  Image as ImageIcon,
  Sparkles,
  BarChart3,
  Lightbulb,
  Clock,
  X,
  Loader2,
  Star,
  Palette,
  Layout,
  Eye,
  Tag,
  Type,
  Zap,
  Award,
  AlertCircle,
  CheckCircle,
  Info,
  Camera,
  Sun,
  Heart,
  Focus,
  Wrench,
  Package,
  Layers,
  FileImage,
  ShieldCheck,
  ArrowLeft,
  RefreshCw
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip
} from 'recharts'
import { toast } from 'sonner'

// 图片分类类型
type CategoryType = 'packaging_design' | 'product_label' | 'photograph' | 'artwork' | 'other'

// 分类配置
const categoryConfig: Record<CategoryType, { label: string; icon: React.ElementType; color: string; bgColor: string }> = {
  packaging_design: { 
    label: '包装设计', 
    icon: Package, 
    color: 'text-orange-500',
    bgColor: 'bg-orange-500'
  },
  product_label: { 
    label: '产品标签', 
    icon: Tag, 
    color: 'text-purple-500',
    bgColor: 'bg-purple-500'
  },
  photograph: { 
    label: '摄影照片', 
    icon: Camera, 
    color: 'text-blue-500',
    bgColor: 'bg-blue-500'
  },
  artwork: { 
    label: '艺术作品', 
    icon: Layers, 
    color: 'text-pink-500',
    bgColor: 'bg-pink-500'
  },
  other: { 
    label: '其他类型', 
    icon: FileImage, 
    color: 'text-gray-500',
    bgColor: 'bg-gray-500'
  }
}

// 包装设计评分维度配置
const packagingDimensions = [
  { key: 'colorHarmony', label: '色彩和谐度', icon: Palette, color: '#f97316' },
  { key: 'compositionBalance', label: '构图平衡度', icon: Layout, color: '#22c55e' },
  { key: 'visualHierarchy', label: '视觉层次感', icon: Eye, color: '#3b82f6' },
  { key: 'brandIdentity', label: '品牌识别度', icon: Tag, color: '#a855f7' },
  { key: 'informationClarity', label: '信息清晰度', icon: Type, color: '#ec4899' },
  { key: 'creativityScore', label: '创意新颖度', icon: Zap, color: '#14b8a6' },
]

// 摄影/艺术作品评分维度配置
const photographDimensions = [
  { key: 'composition', label: '构图质量', icon: Layout, color: '#f97316' },
  { key: 'lighting', label: '光线运用', icon: Sun, color: '#eab308' },
  { key: 'colorTone', label: '色调氛围', icon: Palette, color: '#22c55e' },
  { key: 'subjectFocus', label: '主体突出', icon: Focus, color: '#3b82f6' },
  { key: 'emotionalImpact', label: '情感冲击', icon: Heart, color: '#ec4899' },
  { key: 'technicalQuality', label: '技术质量', icon: Wrench, color: '#14b8a6' },
]

// 分类结果接口
interface ClassificationResult {
  category: CategoryType
  confidence: number
  description: string
  evaluationType?: string
}

// 评价结果接口
interface EvaluationResult {
  id: string
  colorHarmony?: number | null
  compositionBalance?: number | null
  visualHierarchy?: number | null
  brandIdentity?: number | null
  informationClarity?: number | null
  creativityScore?: number | null
  composition?: number | null
  lighting?: number | null
  colorTone?: number | null
  subjectFocus?: number | null
  emotionalImpact?: number | null
  technicalQuality?: number | null
  overallScore: number
  strengths: string
  improvements: string
  detailedAnalysis: string
  createdAt: string
}

// 错误响应接口
interface ErrorResponse {
  success: false
  error: string
  errorType: string
  classification?: ClassificationResult
  message?: string
  details?: string
}

// 历史记录接口
interface HistoryItem {
  id: string
  imageUrl: string
  imageName: string | null
  category: string
  categoryDescription: string | null
  overallScore: number
  createdAt: string
}

export default function Home() {
  const [activeTab, setActiveTab] = useState('upload')
  const [imageUrl, setImageUrl] = useState('')
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [uploadedImageName, setUploadedImageName] = useState<string>('')
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [classification, setClassification] = useState<ClassificationResult | null>(null)
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [packagingOnlyMode, setPackagingOnlyMode] = useState(true) // 默认开启仅包装设计模式
  const [errorInfo, setErrorInfo] = useState<ErrorResponse | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 获取历史记录
  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true)
    try {
      const response = await fetch('/api/evaluate?limit=20')
      const data = await response.json()
      if (data.success) {
        setHistory(data.evaluations)
      }
    } catch (error) {
      console.error('获取历史记录失败:', error)
    } finally {
      setIsLoadingHistory(false)
    }
  }, [])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  // 处理文件上传
  const handleFileUpload = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('请上传图片文件')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const base64 = e.target?.result as string
      setUploadedImage(base64)
      setUploadedImageName(file.name)
      setImageUrl('')
      setClassification(null)
      setEvaluationResult(null)
      setErrorInfo(null)
    }
    reader.readAsDataURL(file)
  }, [])

  // 拖拽上传处理
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) {
      handleFileUpload(file)
    }
  }, [handleFileUpload])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
  }, [])

  // URL提交处理
  const handleUrlSubmit = useCallback(() => {
    if (!imageUrl.trim()) {
      toast.error('请输入图片URL')
      return
    }
    setUploadedImage(imageUrl)
    setUploadedImageName('URL图片')
    setClassification(null)
    setEvaluationResult(null)
    setErrorInfo(null)
  }, [imageUrl])

  // 开始评价
  const handleEvaluate = useCallback(async (forceContinue = false) => {
    const imageToEvaluate = uploadedImage || imageUrl
    
    if (!imageToEvaluate) {
      toast.error('请先上传图片或输入图片URL')
      return
    }

    setIsEvaluating(true)
    setClassification(null)
    setEvaluationResult(null)
    setErrorInfo(null)

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: imageToEvaluate,
          imageName: uploadedImageName,
          packagingOnly: packagingOnlyMode && !forceContinue
        })
      })

      const data = await response.json()
      
      if (data.success) {
        setClassification(data.classification)
        setEvaluationResult(data.evaluation)
        setActiveTab('result')
        toast.success('评价完成！')
        fetchHistory()
      } else {
        // 处理错误
        const errorData = data as ErrorResponse
        setErrorInfo(errorData)
        
        if (errorData.errorType === 'NOT_PACKAGING' && errorData.classification) {
          setClassification(errorData.classification)
          toast.warning('检测到非包装设计图片')
        } else if (errorData.errorType === 'AUTH_ERROR') {
          toast.error('AI服务认证失败，请联系管理员')
        } else if (errorData.errorType === 'SERVICE_UNAVAILABLE') {
          toast.error('AI服务暂时不可用，请稍后再试')
        } else {
          toast.error(errorData.error || '评价失败，请重试')
        }
      }
    } catch (error) {
      console.error('评价错误:', error)
      toast.error('网络错误，请稍后重试')
      setErrorInfo({
        success: false,
        error: '网络错误，请稍后重试',
        errorType: 'NETWORK_ERROR'
      })
    } finally {
      setIsEvaluating(false)
    }
  }, [uploadedImage, imageUrl, uploadedImageName, packagingOnlyMode, fetchHistory])

  // 清除图片
  const handleClearImage = useCallback(() => {
    setUploadedImage(null)
    setUploadedImageName('')
    setImageUrl('')
    setClassification(null)
    setEvaluationResult(null)
    setErrorInfo(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

  // 获取评分等级
  const getScoreLevel = (score: number) => {
    if (score >= 90) return { label: '优秀', color: 'text-green-500', bgColor: 'bg-green-500' }
    if (score >= 75) return { label: '良好', color: 'text-emerald-500', bgColor: 'bg-emerald-500' }
    if (score >= 60) return { label: '中等', color: 'text-yellow-500', bgColor: 'bg-yellow-500' }
    if (score >= 40) return { label: '一般', color: 'text-orange-500', bgColor: 'bg-orange-500' }
    return { label: '待改进', color: 'text-red-500', bgColor: 'bg-red-500' }
  }

  // 获取当前使用的评分维度
  const getCurrentDimensions = () => {
    if (!classification) return packagingDimensions
    return classification.evaluationType === 'packaging' ? packagingDimensions : photographDimensions
  }

  // 准备雷达图数据
  const radarData = evaluationResult ? getCurrentDimensions().map(dim => ({
    subject: dim.label.replace(/[度量感]$/, ''),
    value: evaluationResult[dim.key as keyof EvaluationResult] as number || 0,
    fullMark: 100
  })) : []

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* 头部 */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-md dark:bg-slate-900/80">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  计算美学评价系统
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  面向包装设计的智能美学分析
                </p>
              </div>
            </div>
            <Badge variant="outline" className="hidden sm:flex gap-1">
              <Star className="w-3 h-3" />
              AI驱动的专业评价
            </Badge>
          </div>
        </div>
      </header>

      {/* 主内容 */}
      <main className="flex-1 container mx-auto px-4 py-6">
        {/* 介绍区域 */}
        <section className="mb-8">
          <Card className="border-0 shadow-lg bg-gradient-to-r from-orange-500/10 via-rose-500/10 to-purple-500/10">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center flex-shrink-0">
                  <Award className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                    智能分类 · 精准评价
                  </h2>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    系统会自动识别上传图片的类型（<strong>包装设计</strong>、<strong>产品标签</strong>、<strong>摄影作品</strong>、<strong>艺术作品</strong>等），
                    并根据不同类型采用专门的评价维度。开启"包装设计模式"后，仅接受包装设计类图片进行评价。
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 功能选项卡 */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
            <TabsTrigger value="upload" className="gap-2">
              <Upload className="w-4 h-4" />
              <span className="hidden sm:inline">上传作品</span>
            </TabsTrigger>
            <TabsTrigger value="result" className="gap-2" disabled={!evaluationResult}>
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">评价结果</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <Clock className="w-4 h-4" />
              <span className="hidden sm:inline">历史记录</span>
            </TabsTrigger>
          </TabsList>

          {/* 上传区域 */}
          <TabsContent value="upload" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* 上传方式选择 */}
              <Card className="border-0 shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5 text-orange-500" />
                    上传作品
                  </CardTitle>
                  <CardDescription>
                    支持上传本地图片或输入图片URL，系统会自动识别作品类型
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* 包装设计模式开关 */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-orange-500" />
                      <div>
                        <Label htmlFor="packaging-mode" className="font-medium text-slate-700 dark:text-slate-200">
                          包装设计模式
                        </Label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          开启后仅接受包装设计/产品标签图片
                        </p>
                      </div>
                    </div>
                    <Switch
                      id="packaging-mode"
                      checked={packagingOnlyMode}
                      onCheckedChange={setPackagingOnlyMode}
                    />
                  </div>

                  {/* 拖拽上传区域 */}
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    className="relative border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center hover:border-orange-400 hover:bg-orange-50/50 dark:hover:bg-orange-950/20 transition-all cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleFileUpload(file)
                      }}
                    />
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <Upload className="w-8 h-8 text-slate-400" />
                      </div>
                      <div>
                        <p className="text-lg font-medium text-slate-700 dark:text-slate-200">
                          拖拽图片到此处或点击上传
                        </p>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                          支持 JPG、PNG、WebP 格式
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 分隔线 */}
                  <div className="relative">
                    <Separator />
                    <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 px-3 text-xs text-slate-400">
                      或者
                    </span>
                  </div>

                  {/* URL输入 */}
                  <div className="flex gap-2">
                    <Input
                      placeholder="输入图片URL..."
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="flex-1"
                    />
                    <Button onClick={handleUrlSubmit} variant="secondary">
                      加载
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* 预览区域 */}
              <Card className="border-0 shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-orange-500" />
                    图片预览
                  </CardTitle>
                  <CardDescription>
                    确认图片后点击开始评价，系统将自动识别作品类型
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden flex items-center justify-center">
                    {uploadedImage ? (
                      <>
                        <img
                          src={uploadedImage}
                          alt="预览图片"
                          className="max-w-full max-h-full object-contain"
                        />
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-8 w-8"
                          onClick={handleClearImage}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                        {uploadedImageName && (
                          <div className="absolute bottom-2 left-2 right-2">
                            <Badge variant="secondary" className="w-full justify-center truncate">
                              {uploadedImageName}
                            </Badge>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center p-8">
                        <ImageIcon className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                        <p className="text-slate-500 dark:text-slate-400">
                          上传图片后在此预览
                        </p>
                      </div>
                    )}
                  </div>

                  {/* 错误提示 */}
                  {errorInfo && errorInfo.errorType === 'NOT_PACKAGING' && classification && (
                    <Alert className="mt-4 border-amber-200 bg-amber-50 dark:bg-amber-950/20">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      <AlertTitle className="text-amber-700 dark:text-amber-400">
                        非包装设计图片
                      </AlertTitle>
                      <AlertDescription className="text-amber-600 dark:text-amber-300">
                        <p className="mb-2">
                          检测到这是一张「<strong>{categoryConfig[classification.category]?.label}</strong>」，
                          不是包装设计类图片。
                        </p>
                        <p className="text-sm mb-3">
                          {classification.description}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleClearImage}
                            className="gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            重新上传
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleEvaluate(true)}
                            className="gap-1 bg-amber-500 hover:bg-amber-600"
                          >
                            继续评价
                          </Button>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  {/* 服务不可用错误提示 */}
                  {errorInfo && (errorInfo.errorType === 'AUTH_ERROR' || errorInfo.errorType === 'SERVICE_UNAVAILABLE') && (
                    <Alert className="mt-4 border-red-200 bg-red-50 dark:bg-red-950/20">
                      <AlertCircle className="h-4 w-4 text-red-500" />
                      <AlertTitle className="text-red-700 dark:text-red-400">
                        AI 服务配置错误
                      </AlertTitle>
                      <AlertDescription className="text-red-600 dark:text-red-300">
                        <p className="mb-2">
                          {errorInfo.error}
                        </p>
                        {errorInfo.details && (
                          <p className="text-xs mb-3 opacity-70">
                            技术详情：{errorInfo.details}
                          </p>
                        )}
                        <div className="mt-3 p-3 bg-red-100/50 dark:bg-red-900/30 rounded-lg text-sm">
                          <p className="font-medium mb-2">📋 API Token 配置方法：</p>
                          <ol className="list-decimal list-inside space-y-1 text-xs">
                            <li>在项目目录创建 <code className="px-1 py-0.5 bg-red-200/50 dark:bg-red-800/50 rounded">.z-ai-config</code> 文件</li>
                            <li>添加配置内容（替换 YOUR_TOKEN）：
                              <pre className="mt-1 p-2 bg-slate-800 text-green-400 rounded text-xs overflow-x-auto">
{`{
  "baseUrl": "http://172.25.136.210:8080/v1",
  "apiKey": "Z.ai",
  "token": "YOUR_API_TOKEN"
}`}
                              </pre>
                            </li>
                            <li>重启开发服务器</li>
                          </ol>
                          <p className="mt-2 text-xs">
                            如需获取 API Token，请联系系统管理员或查看相关文档。
                          </p>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}

                  <Button
                    onClick={() => handleEvaluate(false)}
                    disabled={!uploadedImage || isEvaluating}
                    className="w-full mt-4 h-12 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-medium"
                    size="lg"
                  >
                    {isEvaluating ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        正在分析中...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 mr-2" />
                        开始美学评价
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 评价结果 */}
          <TabsContent value="result" className="space-y-6">
            {classification && evaluationResult && (
              <>
                {/* 分类信息卡片 */}
                <Card className="border-0 shadow-md overflow-hidden">
                  <div className={`bg-gradient-to-r ${
                    classification.category === 'packaging_design' ? 'from-orange-500 to-amber-500' :
                    classification.category === 'product_label' ? 'from-purple-500 to-pink-500' :
                    classification.category === 'photograph' ? 'from-blue-500 to-cyan-500' :
                    classification.category === 'artwork' ? 'from-pink-500 to-rose-500' :
                    'from-gray-500 to-slate-500'
                  } p-6 text-white`}>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        {(() => {
                          const config = categoryConfig[classification.category]
                          const IconComponent = config.icon
                          return (
                            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                              <IconComponent className="w-8 h-8 text-white" />
                            </div>
                          )
                        })()}
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-white/80 text-sm">识别类型</span>
                            <Badge className="bg-white/20 hover:bg-white/30 text-white text-xs">
                              置信度 {(classification.confidence * 100).toFixed(0)}%
                            </Badge>
                          </div>
                          <h3 className="text-2xl font-bold">
                            {categoryConfig[classification.category]?.label || '未知类型'}
                          </h3>
                          <p className="text-white/80 text-sm mt-1">
                            {classification.description}
                          </p>
                        </div>
                      </div>
                      <div className="text-center md:text-right">
                        <p className="text-white/80 text-sm mb-1">综合评分</p>
                        <div className="flex items-baseline gap-1">
                          <span className="text-5xl font-bold">
                            {evaluationResult.overallScore.toFixed(1)}
                          </span>
                          <span className="text-xl text-white/60">/ 100</span>
                        </div>
                        <Badge className="mt-2 bg-white/20 hover:bg-white/30">
                          {getScoreLevel(evaluationResult.overallScore).label}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                  {/* 雷达图 */}
                  <Card className="border-0 shadow-md">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-orange-500" />
                        维度分析雷达图
                      </CardTitle>
                      <CardDescription>
                        {classification.evaluationType === 'packaging' 
                          ? '包装设计六大维度评分' 
                          : '视觉作品六大维度评分'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart data={radarData}>
                            <PolarGrid stroke="#e2e8f0" />
                            <PolarAngleAxis
                              dataKey="subject"
                              tick={{ fill: '#64748b', fontSize: 12 }}
                            />
                            <PolarRadiusAxis
                              angle={30}
                              domain={[0, 100]}
                              tick={{ fill: '#94a3b8', fontSize: 10 }}
                            />
                            <Radar
                              name="评分"
                              dataKey="value"
                              stroke={classification.evaluationType === 'packaging' ? '#f97316' : '#3b82f6'}
                              fill={classification.evaluationType === 'packaging' ? '#f97316' : '#3b82f6'}
                              fillOpacity={0.3}
                              strokeWidth={2}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#1e293b',
                                border: 'none',
                                borderRadius: '8px',
                                color: 'white'
                              }}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 各维度评分 */}
                  <Card className="border-0 shadow-md">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Star className="w-5 h-5 text-orange-500" />
                        详细评分
                      </CardTitle>
                      <CardDescription>
                        各维度得分详情
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {getCurrentDimensions().map((dim) => {
                        const score = evaluationResult[dim.key as keyof EvaluationResult] as number | null
                        const level = getScoreLevel(score || 0)
                        const Icon = dim.icon
                        return (
                          <div key={dim.key} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Icon className="w-4 h-4" style={{ color: dim.color }} />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                  {dim.label}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold" style={{ color: dim.color }}>
                                  {(score || 0).toFixed(1)}
                                </span>
                                <Badge variant="outline" className={`text-xs ${level.color}`}>
                                  {level.label}
                                </Badge>
                              </div>
                            </div>
                            <Progress value={score || 0} className="h-2" />
                          </div>
                        )
                      })}
                    </CardContent>
                  </Card>
                </div>

                {/* 优点与建议 */}
                <div className="grid gap-6 lg:grid-cols-2">
                  {/* 优点分析 */}
                  <Card className="border-0 shadow-md">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-green-600 dark:text-green-400">
                        <CheckCircle className="w-5 h-5" />
                        设计优点
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-48">
                        <div className="text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                          {evaluationResult.strengths}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>

                  {/* 改进建议 */}
                  <Card className="border-0 shadow-md">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
                        <Lightbulb className="w-5 h-5" />
                        改进建议
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-48">
                        <div className="text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                          {evaluationResult.improvements}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>

                {/* 详细分析 */}
                <Card className="border-0 shadow-md">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Info className="w-5 h-5 text-orange-500" />
                      专业分析报告
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      <div className="text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                        {evaluationResult.detailedAnalysis}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                {/* 返回按钮 */}
                <div className="flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => setActiveTab('upload')}
                    className="gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    返回上传新图片
                  </Button>
                </div>
              </>
            )}
          </TabsContent>

          {/* 历史记录 */}
          <TabsContent value="history" className="space-y-6">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-orange-500" />
                  评价历史
                </CardTitle>
                <CardDescription>
                  您最近的评价记录
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingHistory ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
                  </div>
                ) : history.length === 0 ? (
                  <div className="text-center py-12">
                    <AlertCircle className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-500 dark:text-slate-400">
                      暂无评价记录
                    </p>
                    <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
                      上传作品开始评价
                    </p>
                  </div>
                ) : (
                  <ScrollArea className="h-96">
                    <div className="space-y-3">
                      {history.map((item) => {
                        const config = categoryConfig[item.category as CategoryType] || categoryConfig.other
                        const IconComponent = config.icon
                        return (
                          <div
                            key={item.id}
                            className="flex items-center gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <div className={`w-12 h-12 rounded-lg ${config.bgColor}/10 flex items-center justify-center flex-shrink-0`}>
                              <IconComponent className={`w-6 h-6 ${config.color}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-slate-700 dark:text-slate-200 truncate">
                                  {item.imageName || '设计作品'}
                                </p>
                                <Badge variant="outline" className={`text-xs ${config.color}`}>
                                  {config.label}
                                </Badge>
                              </div>
                              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                {item.categoryDescription}
                              </p>
                              <p className="text-xs text-slate-400 dark:text-slate-500">
                                {new Date(item.createdAt).toLocaleString('zh-CN')}
                              </p>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold text-orange-500">
                                {item.overallScore.toFixed(1)}
                              </div>
                              <Badge variant="outline" className={getScoreLevel(item.overallScore).color}>
                                {getScoreLevel(item.overallScore).label}
                              </Badge>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* 页脚 */}
      <footer className="border-t bg-white dark:bg-slate-900 mt-auto">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span className="text-sm text-slate-600 dark:text-slate-400">
                面向包装设计的计算美学评价系统
              </span>
            </div>
            <div className="text-sm text-slate-500 dark:text-slate-500">
              自动识别类型 · 专业维度评价
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
