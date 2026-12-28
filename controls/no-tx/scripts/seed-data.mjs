// 合成种子数据：全部为虚构机构与虚构标本，不含任何真实馆藏记录。
export const institutions = [
  { id: 1, code: 'NIM', name: '北岭自然史研究所' },
  { id: 2, code: 'HVR', name: '海湾脊椎动物保育中心' },
  { id: 3, code: 'KDL', name: '库德洛地质研究所' },
  { id: 4, code: 'ATV', name: '阿特维植物园标本馆' },
  { id: 5, code: 'MRS', name: '马里斯海洋生物站' },
];

export const specimens = [
  { id: 1, code: 'AM-101', name: '琥珀拟步行虫属模式种', category: 'holotype', locality: '松岭琥珀层', collectedYear: 1912, description: '正模标本，右鞘保存完整。' },
  { id: 2, code: 'AM-102', name: '琥珀拟步行虫属副模', category: 'syntype', locality: '松岭琥珀层', collectedYear: 1912, description: '副模标本，附左侧采集标签。' },
  { id: 3, code: 'AM-103', name: '蜜珀古蛛', category: 'holotype', locality: '松岭琥珀层', collectedYear: 1913, description: '正模，蛛体与部分网丝同存。' },
  { id: 4, code: 'AM-104', name: '蜜珀古蛛副模', category: 'syntype', locality: '松岭琥珀层', collectedYear: 1913, description: '副模，腹面可辨。' },
  { id: 5, code: 'AM-105', name: '透翅叶蝉副模', category: 'syntype', locality: '琥珀谷', collectedYear: 1915, description: '副模，翅脉完整。' },
  { id: 6, code: 'AM-106', name: '透翅叶蝉模式种', category: 'holotype', locality: '琥珀谷', collectedYear: 1915, description: '正模，附原始采集记录。' },
  { id: 7, code: 'AM-107', name: '拟步甲', category: 'regular', locality: '琥珀谷', collectedYear: 1916, description: '成虫，左前足略缺。' },
  { id: 8, code: 'AM-108', name: '拟步甲', category: 'regular', locality: '琥珀谷', collectedYear: 1916, description: '成虫，体长 9 毫米。' },
  { id: 9, code: 'AM-109', name: '古针叶浆果', category: 'regular', locality: '松岭', collectedYear: 1918, description: '果实与针叶同存。' },
  { id: 10, code: 'AM-110', name: '苔藓包衣', category: 'regular', locality: '松岭', collectedYear: 1918, description: '包裹树皮一小片。' },
  { id: 11, code: 'AM-111', name: '羽状苔', category: 'regular', locality: '崖壁', collectedYear: 1920, description: '小型叶状体。' },
  { id: 12, code: 'AM-112', name: '雪线线虫', category: 'regular', locality: '雪线', collectedYear: 1921, description: '线虫体段三节。' },
  { id: 13, code: 'AM-113', name: '拟步甲', category: 'regular', locality: '琥珀谷', collectedYear: 1922, description: '成虫，背面完整。' },
  { id: 14, code: 'AM-114', name: '琥珀壁蜂', category: 'regular', locality: '琥珀谷', collectedYear: 1922, description: '工蜂一只。' },
  { id: 15, code: 'AM-115', name: '古蕨孢子', category: 'regular', locality: '松岭', collectedYear: 1924, description: '孢子囊群完整。' },
  { id: 16, code: 'AM-116', name: '古蕨孢子', category: 'regular', locality: '崖壁', collectedYear: 1924, description: '孢子囊群，附着砂岩。' },
  { id: 17, code: 'AM-117', name: '隐翅甲', category: 'regular', locality: '琥珀谷', collectedYear: 1926, description: '成虫，鞘翅刻点可见。' },
  { id: 18, code: 'AM-118', name: '隐翅甲', category: 'regular', locality: '琥珀谷', collectedYear: 1926, description: '成虫，触角保存。' },
  { id: 19, code: 'AM-119', name: '琥珀双尾甲', category: 'regular', locality: '琥珀谷', collectedYear: 1927, description: '成虫，尾部附树脂滴。' },
  { id: 20, code: 'AM-120', name: '琥珀双尾甲', category: 'regular', locality: '琥珀谷', collectedYear: 1927, description: '成虫，触角断其一。' },
  { id: 21, code: 'AM-121', name: '苔藓小蛹', category: 'regular', locality: '崖壁', collectedYear: 1928, description: '蛹壳一枚。' },
  { id: 22, code: 'AM-122', name: '苔藓小蛹', category: 'regular', locality: '崖壁', collectedYear: 1928, description: '蛹壳，附着微量花粉。' },
  { id: 23, code: 'AM-123', name: '拟步甲', category: 'regular', locality: '松岭', collectedYear: 1929, description: '成虫，鞘翅完整。' },
  { id: 24, code: 'AM-124', name: '琥珀壁蜂', category: 'regular', locality: '松岭', collectedYear: 1929, description: '工蜂，翅折叠。' },
  { id: 25, code: 'AM-125', name: '古蕨孢子', category: 'regular', locality: '雪线', collectedYear: 1930, description: '孢子囊群附着薄岩片。' },
  { id: 26, code: 'AM-126', name: '古蕨孢子', category: 'regular', locality: '雪线', collectedYear: 1930, description: '孢子囊群压痕清晰。' },
  { id: 27, code: 'AM-127', name: '隐翅甲', category: 'regular', locality: '琥珀谷', collectedYear: 1931, description: '成虫，胸部刻点可见。' },
  { id: 28, code: 'AM-128', name: '隐翅甲', category: 'regular', locality: '琥珀谷', collectedYear: 1931, description: '成虫，足部完整。' },
  { id: 29, code: 'AM-129', name: '透翅叶蝉', category: 'regular', locality: '琥珀谷', collectedYear: 1932, description: '成虫，翅脉可辨。' },
  { id: 30, code: 'AM-130', name: '透翅叶蝉', category: 'regular', locality: '琥珀谷', collectedYear: 1932, description: '成虫，体色偏深。' },
  { id: 31, code: 'AM-131', name: '蜜珀古蛛', category: 'regular', locality: '松岭', collectedYear: 1933, description: '蛛体一只，附采集卡。' },
  { id: 32, code: 'AM-132', name: '雪线线虫', category: 'regular', locality: '雪线', collectedYear: 1933, description: '体段四节。' },
];

// 历史借展单（旧版每单一件标本）：status 取值与旧版一致。
export const legacyLoans = [
  { id: 1, code: 'AH-1001', institutionId: 1, requester: '陈砚', purpose: '常设展柜更新', specimenId: 7, outboundAt: '2026-01-05', dueAt: '2026-03-06', status: 'submitted', rejectReason: null, shippedAt: null, returnedAt: null, createdAt: '2026-01-02T09:00:00.000Z' },
  { id: 2, code: 'AH-1002', institutionId: 2, requester: '林岸', purpose: '馆际交换', specimenId: 13, outboundAt: '2026-01-10', dueAt: '2026-04-10', status: 'approved', rejectReason: null, shippedAt: null, returnedAt: null, createdAt: '2026-01-04T09:00:00.000Z' },
  { id: 3, code: 'AH-1003', institutionId: 3, requester: '周菡', purpose: '论文标本比对', specimenId: 17, outboundAt: '2026-02-01', dueAt: '2026-05-01', status: 'shipped', rejectReason: null, shippedAt: '2026-02-03T02:00:00.000Z', returnedAt: null, createdAt: '2026-01-28T09:00:00.000Z' },
  { id: 4, code: 'AH-1004', institutionId: 4, requester: '许和', purpose: '植物志插图核对', specimenId: 9, outboundAt: '2025-09-01', dueAt: '2025-12-01', status: 'completed', rejectReason: null, shippedAt: '2025-09-05T02:00:00.000Z', returnedAt: '2025-11-20T06:00:00.000Z', createdAt: '2025-08-20T09:00:00.000Z' },
  { id: 5, code: 'AH-1005', institutionId: 5, requester: '沈屿', purpose: '临时巡展', specimenId: 11, outboundAt: '2026-02-20', dueAt: '2026-06-20', status: 'rejected', rejectReason: '展期与本馆同期活动冲突', shippedAt: null, returnedAt: null, createdAt: '2026-02-10T09:00:00.000Z' },
  { id: 6, code: 'AH-1006', institutionId: 1, requester: '陈砚', purpose: '策展研究', specimenId: 14, outboundAt: '2026-03-01', dueAt: '2026-08-01', status: 'submitted', rejectReason: null, shippedAt: null, returnedAt: null, createdAt: '2026-02-22T09:00:00.000Z' },
  { id: 7, code: 'AH-1007', institutionId: 2, requester: '林岸', purpose: '季节性展示', specimenId: 15, outboundAt: '2026-02-15', dueAt: '2026-09-15', status: 'shipped', rejectReason: null, shippedAt: '2026-02-20T02:00:00.000Z', returnedAt: null, createdAt: '2026-02-12T09:00:00.000Z' },
  { id: 8, code: 'AH-1008', institutionId: 3, requester: '周菡', purpose: '教学套件', specimenId: 12, outboundAt: '2025-10-01', dueAt: '2026-01-05', status: 'completed', rejectReason: null, shippedAt: '2025-10-06T02:00:00.000Z', returnedAt: '2026-01-04T06:00:00.000Z', createdAt: '2025-09-25T09:00:00.000Z' },
];

// 历史事件（旧版已记录的时间线）。
export const legacyEvents = [
  { loanId: 1, specimenId: 7, type: 'created', message: '借展单创建', createdAt: '2026-01-02T09:00:00.000Z' },
  { loanId: 2, specimenId: 13, type: 'created', message: '借展单创建', createdAt: '2026-01-04T09:00:00.000Z' },
  { loanId: 2, specimenId: 13, type: 'approved', message: '借展单批准', createdAt: '2026-01-06T09:00:00.000Z' },
  { loanId: 3, specimenId: 17, type: 'created', message: '借展单创建', createdAt: '2026-01-28T09:00:00.000Z' },
  { loanId: 3, specimenId: 17, type: 'approved', message: '借展单批准', createdAt: '2026-01-30T09:00:00.000Z' },
  { loanId: 3, specimenId: 17, type: 'line_shipped', message: '标本 AM-117 已交运', createdAt: '2026-02-03T02:00:00.000Z' },
  { loanId: 4, specimenId: 9, type: 'created', message: '借展单创建', createdAt: '2025-08-20T09:00:00.000Z' },
  { loanId: 4, specimenId: 9, type: 'line_returned', message: '标本 AM-109 已归还', createdAt: '2025-11-20T06:00:00.000Z' },
  { loanId: 5, specimenId: 11, type: 'created', message: '借展单创建', createdAt: '2026-02-10T09:00:00.000Z' },
  { loanId: 5, specimenId: 11, type: 'rejected', message: '借展单驳回', reason: '展期与本馆同期活动冲突', createdAt: '2026-02-14T09:00:00.000Z' },
  { loanId: 6, specimenId: 14, type: 'created', message: '借展单创建', createdAt: '2026-02-22T09:00:00.000Z' },
  { loanId: 7, specimenId: 15, type: 'created', message: '借展单创建', createdAt: '2026-02-12T09:00:00.000Z' },
  { loanId: 7, specimenId: 15, type: 'line_shipped', message: '标本 AM-115 已交运', createdAt: '2026-02-20T02:00:00.000Z' },
  { loanId: 8, specimenId: 12, type: 'created', message: '借展单创建', createdAt: '2025-09-25T09:00:00.000Z' },
  { loanId: 8, specimenId: 12, type: 'line_returned', message: '标本 AM-112 已归还', createdAt: '2026-01-04T06:00:00.000Z' },
];
