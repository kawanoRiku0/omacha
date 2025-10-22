#!/bin/bash

# お抹茶言語サンプルファイルのテストスクリプト

# 色の定義
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# カウンター
TOTAL=0
SUCCESS=0
FAILED=0
FAILED_FILES=()

echo -e "${CYAN}===================================="
echo "お抹茶言語サンプルファイルテスト"
echo -e "====================================${NC}\n"

# samplesディレクトリ内のすべての.ochaファイルを処理
for file in samples/*.ocha; do
    if [ -f "$file" ]; then
        filename=$(basename "$file")
        echo -e "${CYAN}Testing: $filename${NC}"

        # ファイルを実行
        if npm run ocha "$file" > /dev/null 2>&1; then
            echo -e "${GREEN}✓ Passed${NC}"
            ((SUCCESS++))
        else
            echo -e "${RED}✗ Failed${NC}"
            ((FAILED++))
            FAILED_FILES+=("$filename")
        fi

        ((TOTAL++))
        echo ""
    fi
done

# 結果サマリー
echo -e "${CYAN}===================================="
echo "テスト結果サマリー"
echo -e "====================================${NC}\n"

echo "Total: $TOTAL files"
echo -e "${GREEN}Passed: $SUCCESS${NC}"
echo -e "${RED}Failed: $FAILED${NC}"

# 失敗したファイルがある場合
if [ ${#FAILED_FILES[@]} -gt 0 ]; then
    echo -e "\n${RED}Failed tests:${NC}"
    for failed in "${FAILED_FILES[@]}"; do
        echo "  - $failed"
    done
    exit 1
else
    echo -e "\n${GREEN}All tests passed!${NC}"
    exit 0
fi