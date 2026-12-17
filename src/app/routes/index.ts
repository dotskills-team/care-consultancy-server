import { Router } from "express";
import { articleRoutes } from "../modules/article/article.route";
import { authRoutes } from "../modules/auth/auth.route";
import { campaignRoutes } from "../modules/campaign/campaign.route";
import { chatRoutes } from "../modules/chat/chat.route";
import { downloadRoutes } from "../modules/download/download.route";
import { faqRoutes } from "../modules/faq/faq.route";
import { intakeEventRoutes } from "../modules/intakeEvent/intakeEvent.route";
import { leaderMessageRoutes } from "../modules/leaderMessage/leaderMessage.route";
import { continentRoutes } from "../modules/continent/continent.route";
import { countryRoutes } from "../modules/country/country.route";
import { dashboardRoutes } from "../modules/dashboard/dashboard.route";
import { inquiryRoutes } from "../modules/inquiry/inquiry.route";
import { mediaRoutes } from "../modules/media/media.route";
import { partnerRoutes } from "../modules/partner/partner.route";
import { programRoutes } from "../modules/program/program.route";
import { roleRoutes } from "../modules/role/role.route";
import { scholarshipRoutes } from "../modules/scholarship/scholarship.route";
import { serviceRoutes } from "../modules/service/service.route";
import { teamMemberRoutes } from "../modules/teamMember/teamMember.route";
import { testimonialRoutes } from "../modules/testimonial/testimonial.route";
import { universityRoutes } from "../modules/university/university.route";
import { userRoutes } from "../modules/user/user.route";

export const router = Router();

const moduleRoutes = [
  { path: "/auth", route: authRoutes },
  { path: "/user", route: userRoutes },
  { path: "/role", route: roleRoutes },
  { path: "/media", route: mediaRoutes },
  { path: "/continent", route: continentRoutes },
  { path: "/country", route: countryRoutes },
  { path: "/university", route: universityRoutes },
  { path: "/program", route: programRoutes },
  { path: "/inquiry", route: inquiryRoutes },
  { path: "/service", route: serviceRoutes },
  { path: "/article", route: articleRoutes },
  { path: "/faq", route: faqRoutes },
  { path: "/download", route: downloadRoutes },
  { path: "/intake-event", route: intakeEventRoutes },
  { path: "/testimonial", route: testimonialRoutes },
  { path: "/team-member", route: teamMemberRoutes },
  { path: "/leader-message", route: leaderMessageRoutes },
  { path: "/scholarship", route: scholarshipRoutes },
  { path: "/partner", route: partnerRoutes },
  { path: "/campaign", route: campaignRoutes },
  { path: "/dashboard", route: dashboardRoutes },
  { path: "/chat", route: chatRoutes },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
