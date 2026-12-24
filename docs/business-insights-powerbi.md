# Hướng dẫn dựng Business Insights trong Power BI

Trang website trong project là dashboard Next.js; tài liệu này hướng dẫn dựng trang tương ứng trong Power BI Desktop. Không có file PBIX được tạo tự động. Dữ liệu trong project là **synthetic**: số đơn, giá vốn, ngày giao và tỷ lệ trễ đã được mô phỏng/điều chỉnh; không dùng chúng để kết luận về hoạt động ngoài đời thực.

## 1. Nạp dữ liệu và tạo model

1. Chạy `python scripts/generate_data.py` trong thư mục project. Import `data/raw/orders.csv`, `data/processed/order_lines.csv` và `public/order-details.json` qua Power Query. Trong JSON, chuyển danh sách thành bảng; merge `id` với `FactOrders[order_id]` để lấy tên khách hàng và quốc gia. Đổi tên hai bảng CSV thành `FactOrders`, `FactSales`.
2. Đặt kiểu date cho các cột ngày; số thập phân cho `unit_price`, `unit_cost`, `discount`, `revenue`; số nguyên cho `order_id`, `quantity`. Kiểm tra không có dòng sales mồ côi và không nhân bản dòng khi merge lookup.
3. Tạo `DimCustomer` từ `customer_id`, tên, quốc gia; `DimProduct` từ `product`, `category`; `DimShipper` từ `shipper`. Loại bản ghi trùng khóa và kiểm tra một khách hàng chỉ có một quốc gia trong snapshot. Tạo bảng ngày bằng DAX sau, thêm cột `Year = YEAR(DimDate[Date])` và đánh dấu là date table:

```DAX
DimDate = CALENDAR(MIN(FactOrders[order_date]), MAX(FactOrders[order_date]))
```

4. Tạo quan hệ active, lọc một chiều: `DimCustomer[customer_id]` 1→* `FactOrders[customer_id]`; `DimShipper[shipper]` 1→* `FactOrders[shipper]`; `DimDate[Date]` 1→* `FactOrders[order_date]`; `FactOrders[order_id]` 1→* `FactSales[order_id]`; `DimProduct[product]` 1→* `FactSales[product]`. Bảng dimension là model Power BI được dựng thêm; SQLite gốc chỉ có hai bảng vật lý và FK theo `order_id`.

## 2. Measures cốt lõi

Công thức dưới đây dùng dòng bán hàng đã lọc để xác định tập đơn, nên slicer category vẫn ảnh hưởng đến số đơn và tỷ lệ trễ mà không cần bật lọc hai chiều:

```DAX
Revenue = SUM(FactSales[revenue])

Orders = DISTINCTCOUNT(FactSales[order_id])

Late Dispatch Orders =
VAR SelectedOrders = VALUES(FactSales[order_id])
RETURN
    CALCULATE(
        DISTINCTCOUNT(FactOrders[order_id]),
        TREATAS(SelectedOrders, FactOrders[order_id]),
        FILTER(
            FactOrders,
            NOT ISBLANK(FactOrders[shipped_date]) &&
            NOT ISBLANK(FactOrders[required_date]) &&
            FactOrders[shipped_date] > FactOrders[required_date]
        )
    )

Late Dispatch Rate = DIVIDE([Late Dispatch Orders], [Orders])

Simulated Cost =
    SUMX(FactSales, FactSales[quantity] * FactSales[unit_cost])

Simulated Margin % = DIVIDE([Revenue] - [Simulated Cost], [Revenue])

Avg Order to Dispatch Days =
VAR SelectedOrders = VALUES(FactSales[order_id])
RETURN
    CALCULATE(
        AVERAGEX(
            FILTER(FactOrders, NOT ISBLANK(FactOrders[shipped_date])),
            DATEDIFF(FactOrders[order_date], FactOrders[shipped_date], DAY)
        ),
        TREATAS(SelectedOrders, FactOrders[order_id])
    )

Avg Simulated Transit Days =
VAR SelectedOrders = VALUES(FactSales[order_id])
RETURN
    CALCULATE(
        AVERAGEX(
            FILTER(FactOrders, NOT ISBLANK(FactOrders[delivered_date])),
            DATEDIFF(FactOrders[shipped_date], FactOrders[delivered_date], DAY)
        ),
        TREATAS(SelectedOrders, FactOrders[order_id])
    )

Revenue Growth % =
VAR Y = MAX(DimDate[Year])
VAR CurrentRevenue = CALCULATE([Revenue], REMOVEFILTERS(DimDate), DimDate[Year] = Y)
VAR PreviousRevenue = CALCULATE([Revenue], REMOVEFILTERS(DimDate), DimDate[Year] = Y - 1)
RETURN DIVIDE(CurrentRevenue - PreviousRevenue, PreviousRevenue)

Core Market Revenue =
    CALCULATE([Revenue], KEEPFILTERS(DimCustomer[country] IN {"USA", "Germany", "France"}))

Core Market Share = DIVIDE([Core Market Revenue], [Revenue])

Tier 1 Revenue =
VAR ActiveCustomers =
    FILTER(ALLSELECTED(DimCustomer[customer_id]), NOT ISBLANK(CALCULATE([Revenue])))
VAR TopCustomers =
    TOPN(ROUNDUP(COUNTROWS(ActiveCustomers) / 3, 0), ActiveCustomers,
         [Revenue], DESC, DimCustomer[customer_id], ASC)
RETURN CALCULATE([Revenue], KEEPFILTERS(TopCustomers))

Tier 1 Share = DIVIDE([Tier 1 Revenue], [Revenue])
```

Định dạng percentage/currency phù hợp. Kiểm tra `Revenue`, `Orders`, late count, cost và transit với SQLite sau mỗi bước. `unit_cost` và `delivered_date` là dữ liệu mô phỏng. Measure growth so sánh năm lớn nhất trong ngữ cảnh với năm trước; nếu không có năm trước thì để BLANK.

Tier 1 ở ví dụ trên là một phần ba khách hàng có doanh thu cao nhất trong ngữ cảnh chọn, có customer ID làm khóa phụ khi hòa; đây là phân hạng doanh thu, không phải RFM. Thêm measure đếm khách hàng trong cùng `TopCustomers` và đếm số có `CALCULATE([Late Dispatch Rate]) > 0.22` để hiện card rủi ro.

Ví dụ cho slicer rủi ro động và card doanh thu. `RiskTier` là bảng rời, không tạo relationship:

```DAX
RiskTier = DATATABLE("Risk Tier", STRING,
    {{"All"}, {"Higher (>22%)"}, {"Lower (≤22%)"}})

Revenue Risk Scoped =
VAR Choice = SELECTEDVALUE(RiskTier[Risk Tier], "All")
VAR EligibleCustomers =
    FILTER(
        VALUES(DimCustomer[customer_id]),
        VAR Rate = CALCULATE([Late Dispatch Rate])
        RETURN NOT ISBLANK(Rate) &&
            SWITCH(Choice,
                "Higher (>22%)", Rate > 0.22,
                "Lower (≤22%)", Rate <= 0.22,
                TRUE())
    )
RETURN CALCULATE([Revenue], KEEPFILTERS(EligibleCustomers))
```

Với các card khác, dùng cùng tập `EligibleCustomers` trong từng measure scoped tương ứng (`[Orders]`, `[Late Dispatch Orders]`, cost...). Với scatter theo khách hàng, tạo measure 1/0 cùng điều kiện và đặt visual-level filter = 1. Kiểm tra lại mẫu số của tỷ lệ sau khi lọc. Thêm calculated column `Market Group = IF(DimCustomer[country] IN {"USA","Germany","France"}, "Core markets", "Other markets")` để dùng làm slicer.

## 3. Layout và tương tác

- Dùng canvas 16:9, nền slate nhạt, sidebar navy, card trắng. Hàng đầu: bốn card động cho tỷ lệ gửi trễ, category dẫn đầu, tỷ trọng USA/Germany/France và Tier 1; thêm nhãn “ngưỡng xem xét minh họa”, không chép các con số mockup.
- Hàng giữa: stacked bar cho **order→dispatch** và **dispatch→delivered mô phỏng**; không gọi phần đầu là thời gian chuẩn bị kho khi không có mốc picking/packing. Scatter khách hàng: Details = customer, X = Revenue, Y = Late Dispatch Rate; đường tham chiếu 22% là giả định xem xét. Bubble category: Details = category, X = Revenue Growth %, Y = Simulated Margin %, Size = Revenue. Các trường và cách cấu hình scatter/bubble được mô tả trong [Microsoft Learn](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-scatter).
- Hàng cuối: bảng kế hoạch gồm sáng kiến, chỉ tiêu, ROI, thời gian và người phụ trách. Dùng “TBD / chưa ước tính” cho mục tiêu và ROI đến khi có SLA, chi phí và baseline được phê duyệt. Các thời gian và vai trò chỉ là đề xuất.
- `Analysis Scope` dùng `DimDate[Year]`; `Market Group` là cột trong `DimCustomer` đánh dấu USA/Germany/France hay nhóm khác. `Risk Tier` là bảng tham số rời và phải dùng measure có `FILTER(VALUES(DimCustomer[customer_id]), …)` để tính lại tập khách hàng theo tỷ lệ trễ trong ngữ cảnh hiện tại. Measure đó cần được áp dụng nhất quán cho **từng** KPI và visual; không dùng cột cố định nếu muốn tier thay đổi khi slicer thay đổi.
- Thiết lập nút reset bằng bookmark lưu trạng thái slicer mặc định; Microsoft mô tả cách [gán bookmark cho button](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-bookmarks?tabs=powerbi-desktop). Với drill-through, đưa trường customer/category/country vào vùng drill-through trang chi tiết, rồi kiểm tra bộ lọc truyền sang trang đích theo [hướng dẫn Microsoft](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-drill-through-buttons).
- Website xuất báo cáo tóm tắt **CSV**. Trong Power BI Service, dùng **Export → PDF → Current values** nếu cần PDF theo trạng thái lọc, tùy quyền và cấu hình tenant; xem [Microsoft Learn](https://learn.microsoft.com/en-us/power-bi/consumer/end-user-pdf).

## 4. Kiểm tra trước khi trình bày

Lọc thử một năm + thị trường + category, so sánh tổng với SQL, kiểm tra đơn không bị nhân theo số dòng. Chọn một khách hàng, drill-through và đối chiếu đơn chi tiết. Xem trạng thái không có dữ liệu, thử reset và export. Không suy diễn nguyên nhân kho, lợi ích giữ chân hay ROI từ dữ liệu synthetic.
