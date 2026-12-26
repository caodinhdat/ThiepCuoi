export function ScheduleChangeNotice({changedAt}:{changedAt?:number|null}){
 if(!changedAt)return null;
 return <aside className="schedule-change-notice" aria-label="Thông tin tiệc đã cập nhật"><strong>Lịch cưới đã được cập nhật</strong><span>Vui lòng xem lại ngày giờ và địa điểm mới trong thiệp. Nếu cần đổi phản hồi tham dự, hãy liên hệ hai bạn.</span></aside>
}
