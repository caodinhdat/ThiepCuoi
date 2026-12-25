export type Ceremony = { side: string; time: string; date: string; venue: string; address: string };
export type Wedding = { bride: string; groom: string; date: string; greeting: string; story: string; ceremonies: [Ceremony, Ceremony] };
export type Template = "do-son" | "trang-moc" | "ban-in";
export const templates: { id: Template; name: string; description: string; tones: string[] }[] = [
  { id: "do-son", name: "Đỏ Son", description: "Truyền thống · Đỏ & vàng", tones: ["#8F2835","#E0B87F","#FFF6E6"] },
  { id: "trang-moc", name: "Trắng Mộc", description: "Tối giản · Kem & xanh", tones: ["#526A51","#BFCBB3","#F7F5ED"] },
  { id: "ban-in", name: "Bản In", description: "Tạp chí · Nâu & be", tones: ["#41362A","#BB956D","#F3E9D8"] },
];
export const demoWedding: Wedding = {
  bride: "Thanh Mai", groom: "Minh Quân", date: "2027-03-14",
  greeting: "Trân trọng kính mời bạn đến chung vui cùng gia đình trong ngày trọng đại của chúng mình.",
  story: "Một cuộc gặp tình cờ, một tình yêu giản dị. Sau những tháng năm cùng nhau, chúng mình chọn nắm tay và viết tiếp câu chuyện ấy.",
  ceremonies: [
    { side: "Nhà gái", time: "09:00", date: "2027-03-14", venue: "Tư gia nhà gái", address: "Thôn An Bình, xã Minh Hoà (minh hoạ)" },
    { side: "Nhà trai", time: "11:00", date: "2027-03-14", venue: "Tư gia nhà trai", address: "Thôn Bình An, xã Minh Hoà (minh hoạ)" },
  ],
};
export function formatDate(date: string) {
  const [y,m,d] = date.split("-");
  if (!y || !m || !d) return "Chưa chọn ngày";
  return `${d}.${m}.${y}`;
}
export function isTemplate(value: string | null): value is Template {
  return templates.some((item) => item.id === value);
}
