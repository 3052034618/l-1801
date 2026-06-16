import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Users,
  Calendar,
  FileText,
  Star,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Monitor,
  Truck,
  DollarSign,
  AlertCircle,
  Building2,
  Sparkles,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { StationType, RecommendedStation, Station } from '@/types';
import { STATION_TYPE_LABELS } from '@/types';
import { useAuthStore } from '@/store/useAuthStore';
import { useStationStore } from '@/store/useStationStore';
import { useApplicationStore } from '@/store/useApplicationStore';
import { recommendStations } from '@/utils/algorithm';
import { getAreaName, getStationCode, getDepartmentById } from '@/utils/mock';
import { cn } from '@/lib/utils';

type Step = 'form' | 'recommend' | 'confirm';

interface FormData {
  expectedAreaId: string;
  expectedType: StationType;
  expectedMoveDate: string;
  reason: string;
}

interface ValidationErrors {
  expectedAreaId?: string;
  expectedType?: string;
  expectedMoveDate?: string;
  reason?: string;
}

const steps = [
  { key: 'form', label: '填写信息', icon: FileText },
  { key: 'recommend', label: '选择工位', icon: Sparkles },
  { key: 'confirm', label: '确认方案', icon: CheckCircle },
];

export default function StationApplication() {
  const navigate = useNavigate();
  const { currentUser } = useAuthStore();
  const { areas, getStationById } = useStationStore();
  const { submitApplication } = useApplicationStore();

  const [currentStep, setCurrentStep] = useState<Step>('form');
  const [formData, setFormData] = useState<FormData>({
    expectedAreaId: '',
    expectedType: 'open',
    expectedMoveDate: '',
    reason: '',
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [recommendations, setRecommendations] = useState<RecommendedStation[]>([]);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const minDate = today;

  const availableAreas = useMemo(() => {
    if (!currentUser) return [];
    const department = getDepartmentById(currentUser.departmentId);
    const allocatedAreaIds = department?.allocatedAreas || [];
    return areas.filter(
      (area) =>
        allocatedAreaIds.includes(area.id) ||
        area.departmentId === currentUser.departmentId ||
        area.departmentId === null
    );
  }, [areas, currentUser]);

  const stationTypeOptions: { value: StationType; label: string; description: string }[] = [
    { value: 'independent', label: '独立工位', description: '独立办公空间，适合需要专注工作的员工' },
    { value: 'shared', label: '共享工位', description: '多人共享办公区，适合协作型团队' },
    { value: 'open', label: '开放工位', description: '开放式办公区，灵活办公选择' },
  ];

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};

    if (!formData.expectedAreaId) {
      newErrors.expectedAreaId = '请选择期望的办公区域';
    } else if (currentUser) {
      const department = getDepartmentById(currentUser.departmentId);
      const allocatedAreaIds = department?.allocatedAreas || [];
      const selectedArea = areas.find((a) => a.id === formData.expectedAreaId);
      if (
        selectedArea?.departmentId &&
        selectedArea.departmentId !== currentUser.departmentId &&
        !allocatedAreaIds.includes(formData.expectedAreaId)
      ) {
        newErrors.expectedAreaId = '您所在部门无该区域的使用权';
      }
    }

    if (!formData.expectedType) {
      newErrors.expectedType = '请选择工位类型';
    } else if (formData.expectedType === 'independent' && currentUser && currentUser.level < 5) {
      newErrors.expectedType = '级别不足（需≥5级），无法申请独立工位';
    }

    if (!formData.expectedMoveDate) {
      newErrors.expectedMoveDate = '请选择期望搬迁日期';
    } else if (formData.expectedMoveDate < minDate) {
      newErrors.expectedMoveDate = '搬迁日期不能早于今天';
    }

    if (!formData.reason.trim()) {
      newErrors.reason = '请填写申请原因';
    } else if (formData.reason.trim().length < 10) {
      newErrors.reason = '申请原因至少需要10个字符';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const loadRecommendations = async () => {
    if (!currentUser) return;

    setIsLoadingRecommendations(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      const recs = recommendStations(currentUser, formData.expectedType, formData.expectedAreaId);
      setRecommendations(recs);
    } finally {
      setIsLoadingRecommendations(false);
    }
  };

  const handleNext = () => {
    if (currentStep === 'form') {
      if (validateForm()) {
        loadRecommendations();
        setCurrentStep('recommend');
      }
    } else if (currentStep === 'recommend' && selectedStationId) {
      setCurrentStep('confirm');
    }
  };

  const handlePrev = () => {
    if (currentStep === 'recommend') {
      setCurrentStep('form');
    } else if (currentStep === 'confirm') {
      setCurrentStep('recommend');
    }
  };

  const handleSubmit = async () => {
    if (!selectedStationId) return;

    setIsSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      submitApplication({
        expectedAreaId: formData.expectedAreaId,
        expectedType: formData.expectedType,
        expectedMoveDate: formData.expectedMoveDate,
        reason: formData.reason,
      });
      setShowSuccess(true);
      setTimeout(() => {
        navigate('/applications');
      }, 2000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = (score: number) => {
    const stars = Math.round(score / 20);
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={cn(
              'w-4 h-4',
              i < stars ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
            )}
          />
        ))}
        <span className="ml-1 text-sm font-semibold text-gray-700">{score}分</span>
      </div>
    );
  };

  const getMovePlan = () => {
    const moveDate = new Date(formData.expectedMoveDate);
    return {
      prepareDate: new Date(moveDate.getTime() - 2 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
      moveDate: formData.expectedMoveDate,
      completeDate: new Date(moveDate.getTime() + 1 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
    };
  };

  const getCostEstimate = () => {
    const baseCost = formData.expectedType === 'independent' ? 500 : formData.expectedType === 'shared' ? 300 : 200;
    return {
      handlingFee: baseCost,
      equipmentFee: 150,
      cleaningFee: 50,
      total: baseCost + 150 + 50,
    };
  };

  const selectedStation = selectedStationId ? getStationById(selectedStationId) : null;

  useEffect(() => {
    if (currentStep === 'recommend' && recommendations.length === 0 && !isLoadingRecommendations) {
      loadRecommendations();
    }
  }, [currentStep]);

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500">请先登录</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-green-500 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3"
          >
            <CheckCircle2 className="w-6 h-6" />
            <div>
              <p className="font-semibold">申请提交成功！</p>
              <p className="text-sm text-green-100">即将跳转到申请列表...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">工位申请</h1>
        <p className="text-gray-500">填写申请信息，系统将为您智能推荐最适合的工位</p>
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          {steps.map((step, index) => (
            <div key={step.key} className="flex items-center">
              <motion.div
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-full transition-all',
                  currentStep === step.key
                    ? 'bg-blue-500 text-white'
                    : steps.findIndex((s) => s.key === currentStep) > index
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-500'
                )}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {steps.findIndex((s) => s.key === currentStep) > index ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <step.icon className="w-5 h-5" />
                )}
                <span className="font-medium text-sm">{step.label}</span>
              </motion.div>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    'w-16 h-1 mx-2 rounded-full',
                    steps.findIndex((s) => s.key === currentStep) > index
                      ? 'bg-green-400'
                      : 'bg-gray-200'
                  )}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {currentStep === 'form' && (
          <motion.div
            key="form"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-500" />
              填写申请信息
            </h2>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <MapPin className="w-4 h-4 inline mr-1 text-gray-400" />
                  期望办公区域
                </label>
                <select
                  value={formData.expectedAreaId}
                  onChange={(e) => {
                    setFormData({ ...formData, expectedAreaId: e.target.value });
                    if (errors.expectedAreaId) {
                      setErrors({ ...errors, expectedAreaId: undefined });
                    }
                  }}
                  className={cn(
                    'w-full px-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2',
                    errors.expectedAreaId
                      ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
                      : 'border-gray-200 focus:ring-blue-200 focus:border-blue-400'
                  )}
                >
                  <option value="">请选择区域</option>
                  {availableAreas.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name} ({area.floor}层) - 可用{area.availableStations}个工位
                    </option>
                  ))}
                </select>
                {errors.expectedAreaId && (
                  <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.expectedAreaId}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  <Users className="w-4 h-4 inline mr-1 text-gray-400" />
                  工位类型
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {stationTypeOptions.map((option) => {
                    const isDisabled = option.value === 'independent' && currentUser.level < 5;
                    const isSelected = formData.expectedType === option.value;
                    return (
                      <motion.div
                        key={option.value}
                        whileHover={!isDisabled ? { scale: 1.02 } : {}}
                        whileTap={!isDisabled ? { scale: 0.98 } : {}}
                        onClick={() => {
                          if (!isDisabled) {
                            setFormData({ ...formData, expectedType: option.value });
                            if (errors.expectedType) {
                              setErrors({ ...errors, expectedType: undefined });
                            }
                          }
                        }}
                        className={cn(
                          'relative p-4 rounded-xl border-2 cursor-pointer transition-all',
                          isDisabled
                            ? 'opacity-50 cursor-not-allowed border-gray-200 bg-gray-50'
                            : isSelected
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-blue-300 bg-white'
                        )}
                      >
                        {isSelected && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute top-2 right-2"
                          >
                            <CheckCircle className="w-5 h-5 text-blue-500" />
                          </motion.div>
                        )}
                        <div className="font-semibold text-gray-900 mb-1">{option.label}</div>
                        <div className="text-xs text-gray-500">{option.description}</div>
                        {isDisabled && (
                          <div className="mt-2 text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            需要级别≥5级
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
                {errors.expectedType && (
                  <p className="mt-2 text-sm text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.expectedType}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="w-4 h-4 inline mr-1 text-gray-400" />
                  期望搬迁日期
                </label>
                <input
                  type="date"
                  value={formData.expectedMoveDate}
                  min={minDate}
                  onChange={(e) => {
                    setFormData({ ...formData, expectedMoveDate: e.target.value });
                    if (errors.expectedMoveDate) {
                      setErrors({ ...errors, expectedMoveDate: undefined });
                    }
                  }}
                  className={cn(
                    'w-full px-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2',
                    errors.expectedMoveDate
                      ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
                      : 'border-gray-200 focus:ring-blue-200 focus:border-blue-400'
                  )}
                />
                {errors.expectedMoveDate && (
                  <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.expectedMoveDate}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FileText className="w-4 h-4 inline mr-1 text-gray-400" />
                  申请原因
                </label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => {
                    setFormData({ ...formData, reason: e.target.value });
                    if (errors.reason) {
                      setErrors({ ...errors, reason: undefined });
                    }
                  }}
                  rows={4}
                  placeholder="请详细说明申请工位的原因..."
                  className={cn(
                    'w-full px-4 py-3 rounded-xl border transition-all focus:outline-none focus:ring-2 resize-none',
                    errors.reason
                      ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
                      : 'border-gray-200 focus:ring-blue-200 focus:border-blue-400'
                  )}
                />
                <div className="flex justify-between mt-1">
                  {errors.reason ? (
                    <p className="text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.reason}
                    </p>
                  ) : (
                    <span />
                  )}
                  <span className="text-xs text-gray-400">{formData.reason.length}/500</span>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                className="px-6 py-3 bg-blue-500 text-white rounded-xl font-medium flex items-center gap-2 hover:bg-blue-600 transition-colors"
              >
                下一步
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}

        {currentStep === 'recommend' && (
          <motion.div
            key="recommend"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-500" />
              智能推荐工位
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              基于您的申请信息，系统为您匹配以下 {recommendations.length} 个最优工位
            </p>

            {isLoadingRecommendations ? (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
                <p className="text-gray-500">正在为您智能匹配工位...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {recommendations.map((rec, index) => {
                  const station = getStationById(rec.stationId);
                  if (!station) return null;

                  const isSelected = selectedStationId === rec.stationId;

                  return (
                    <motion.div
                      key={rec.stationId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      whileHover={{ scale: 1.03, y: -4 }}
                      onClick={() => setSelectedStationId(rec.stationId)}
                      className={cn(
                        'relative cursor-pointer rounded-2xl p-5 transition-all',
                        isSelected
                          ? 'ring-2 ring-blue-500 shadow-lg'
                          : 'hover:shadow-xl'
                      )}
                      style={{
                        background: isSelected
                          ? 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)'
                          : 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
                      }}
                    >
                      <div
                        className="absolute inset-0 rounded-2xl p-[2px]"
                        style={{
                          background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 50%, #ec4899 100%)',
                          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                          WebkitMaskComposite: 'xor',
                          maskComposite: 'exclude',
                        }}
                      />

                      {isSelected && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute -top-2 -right-2 z-10"
                        >
                          <CheckCircle className="w-7 h-7 text-blue-500 fill-white" />
                        </motion.div>
                      )}

                      <div className="relative">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-lg font-bold text-gray-900">
                            {getStationCode(rec.stationId)}
                          </span>
                          <span
                            className={cn(
                              'px-2 py-1 rounded-full text-xs font-medium',
                              station.type === 'independent'
                                ? 'bg-purple-100 text-purple-700'
                                : station.type === 'shared'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-green-100 text-green-700'
                            )}
                          >
                            {STATION_TYPE_LABELS[station.type]}
                          </span>
                        </div>

                        <div className="mb-3">{renderStars(rec.score)}</div>

                        <div className="flex items-center gap-1 text-sm text-gray-600 mb-3">
                          <Building2 className="w-4 h-4 text-gray-400" />
                          {getAreaName(station.areaId)}
                        </div>

                        <div className="flex items-center gap-1 text-sm text-gray-600 mb-4">
                          <Monitor className="w-4 h-4 text-gray-400" />
                          <span className="truncate">{station.equipment.slice(0, 3).join('、')}</span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {rec.reasons.map((reason, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 text-xs rounded-full border border-blue-100"
                            >
                              {reason}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            <div className="mt-8 flex justify-between">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handlePrev}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium flex items-center gap-2 hover:bg-gray-200 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                上一步
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                disabled={!selectedStationId || isLoadingRecommendations}
                className={cn(
                  'px-6 py-3 rounded-xl font-medium flex items-center gap-2 transition-colors',
                  selectedStationId && !isLoadingRecommendations
                    ? 'bg-blue-500 text-white hover:bg-blue-600'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                )}
              >
                下一步
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}

        {currentStep === 'confirm' && selectedStation && (
          <motion.div
            key="confirm"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-500" />
                确认分配方案
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-500" />
                    工位详情
                  </h3>
                  <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500">工位编号</span>
                      <span className="font-semibold text-gray-900">
                        {getStationCode(selectedStation.id)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">所在区域</span>
                      <span className="font-semibold text-gray-900">
                        {getAreaName(selectedStation.areaId)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">工位类型</span>
                      <span className="font-semibold text-gray-900">
                        {STATION_TYPE_LABELS[selectedStation.type]}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">配备设备</span>
                      <span className="font-semibold text-gray-900 text-right">
                        {selectedStation.equipment.join('、')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900 flex items-center gap-2">
                    <Truck className="w-4 h-4 text-orange-500" />
                    搬迁计划
                  </h3>
                  <div className="bg-gradient-to-br from-orange-50 to-yellow-50 rounded-xl p-4 space-y-3">
                    {(() => {
                      const plan = getMovePlan();
                      return (
                        <>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              准备阶段
                            </span>
                            <span className="font-semibold text-gray-900">{plan.prepareDate}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 flex items-center gap-1">
                              <Truck className="w-4 h-4" />
                              搬迁日期
                            </span>
                            <span className="font-semibold text-orange-600">{plan.moveDate}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-500 flex items-center gap-1">
                              <CheckCircle className="w-4 h-4" />
                              完成验收
                            </span>
                            <span className="font-semibold text-gray-900">{plan.completeDate}</span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                <div className="space-y-4 md:col-span-2">
                  <h3 className="font-medium text-gray-900 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-green-500" />
                    费用估算
                  </h3>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {(() => {
                        const cost = getCostEstimate();
                        return (
                          <>
                            <div className="text-center">
                              <div className="text-gray-500 text-sm mb-1">搬运费</div>
                              <div className="text-lg font-bold text-gray-900">¥{cost.handlingFee}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-gray-500 text-sm mb-1">设备调试费</div>
                              <div className="text-lg font-bold text-gray-900">¥{cost.equipmentFee}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-gray-500 text-sm mb-1">清洁费</div>
                              <div className="text-lg font-bold text-gray-900">¥{cost.cleaningFee}</div>
                            </div>
                            <div className="text-center border-l border-green-200">
                              <div className="text-gray-500 text-sm mb-1">总计</div>
                              <div className="text-2xl font-bold text-green-600">¥{cost.total}</div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-blue-50 rounded-xl">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5" />
                  <div className="text-sm text-blue-700">
                    <p className="font-medium mb-1">温馨提示</p>
                    <p>
                      提交申请后，需经部门经理审批。审批通过后，物业人员将协助您完成搬迁工作。
                      预计审批时间为1-2个工作日。
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handlePrev}
                className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium flex items-center gap-2 hover:bg-gray-200 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                上一步
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-8 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl font-medium flex items-center gap-2 hover:from-blue-600 hover:to-purple-600 transition-all shadow-lg shadow-blue-200"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    提交中...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    提交申请
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
