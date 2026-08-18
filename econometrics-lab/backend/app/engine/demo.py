"""演示数据集生成：30 个省份 × 10 年（2012–2021）的合成面板数据。

变量间构造了合理的经济学关系（digital 由 gdp/城镇化/教育驱动，migration
与经济增长和城镇化正相关），但数据为程序生成，明确标记为 Synthetic Demo Data。
"""
import numpy as np
import pandas as pd

# 30 个省级行政区
PROVINCES = [
    "北京", "天津", "河北", "山西", "内蒙古", "辽宁", "吉林", "黑龙江",
    "上海", "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南",
    "湖北", "湖南", "广东", "广西", "海南", "重庆", "四川", "贵州",
    "云南", "西藏", "陕西", "甘肃", "青海", "宁夏",
]

YEARS = list(range(2012, 2022))

COLUMNS = ["province", "year", "digital", "migration", "gdp", "education", "urbanization", "investment"]


def build_demo_dataframe(seed: int = 42) -> pd.DataFrame:
    """生成演示面板数据。"""
    rng = np.random.default_rng(seed)
    rows: list[dict] = []
    for prov in PROVINCES:
        # 各省基期特征
        gdp_base = float(rng.lognormal(mean=7.4, sigma=0.9))     # 亿元量级
        urban0 = float(rng.uniform(0.35, 0.85))
        edu0 = float(rng.uniform(0.05, 0.22))                     # 高等教育人口占比
        growth = float(rng.uniform(0.05, 0.12))                   # 年均 GDP 增速
        urban_delta = float(rng.uniform(0.004, 0.012))            # 每年城镇化增幅
        mig_base = float(rng.uniform(-0.05, 0.10))                # 迁移率基础水平

        for t, year in enumerate(YEARS):
            gdp = gdp_base * (1 + growth) ** t * (1 + float(rng.normal(0, 0.02)))
            urbanization = min(0.95, urban0 + urban_delta * t + float(rng.normal(0, 0.005)))
            education = min(0.40, edu0 + 0.003 * t + float(rng.normal(0, 0.002)))
            # migration：与相对增速、城镇化水平正相关
            migration = mig_base + 0.15 * (growth - 0.08) + 0.05 * (urbanization - 0.5) + float(rng.normal(0, 0.01))
            # investment：与 gdp、城镇化正相关
            investment = 0.25 * np.log(gdp) + 0.10 * urbanization + float(rng.normal(0, 0.05))
            # digital：由 gdp / 城镇化 / 教育共同驱动 + 噪音
            digital = 0.30 * np.log(gdp) + 0.40 * urbanization + 0.80 * education + float(rng.normal(0, 0.05))

            rows.append(
                {
                    "province": prov,
                    "year": year,
                    "digital": round(digital, 4),
                    "migration": round(migration, 4),
                    "gdp": round(gdp, 2),
                    "education": round(education, 4),
                    "urbanization": round(urbanization, 4),
                    "investment": round(investment, 4),
                }
            )
    return pd.DataFrame(rows, columns=COLUMNS)
