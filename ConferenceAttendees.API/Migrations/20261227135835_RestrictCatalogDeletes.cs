using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ConferenceAttendees.API.Migrations
{
    /// <inheritdoc />
    public partial class RestrictCatalogDeletes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Attendees_Genders_GenderId",
                table: "Attendees");

            migrationBuilder.DropForeignKey(
                name: "FK_Attendees_JobRoles_JobRoleId",
                table: "Attendees");

            migrationBuilder.DropForeignKey(
                name: "FK_Attendees_ReferralSources_ReferralSourceId",
                table: "Attendees");

            migrationBuilder.AddForeignKey(
                name: "FK_Attendees_Genders_GenderId",
                table: "Attendees",
                column: "GenderId",
                principalTable: "Genders",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Attendees_JobRoles_JobRoleId",
                table: "Attendees",
                column: "JobRoleId",
                principalTable: "JobRoles",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Attendees_ReferralSources_ReferralSourceId",
                table: "Attendees",
                column: "ReferralSourceId",
                principalTable: "ReferralSources",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Attendees_Genders_GenderId",
                table: "Attendees");

            migrationBuilder.DropForeignKey(
                name: "FK_Attendees_JobRoles_JobRoleId",
                table: "Attendees");

            migrationBuilder.DropForeignKey(
                name: "FK_Attendees_ReferralSources_ReferralSourceId",
                table: "Attendees");

            migrationBuilder.AddForeignKey(
                name: "FK_Attendees_Genders_GenderId",
                table: "Attendees",
                column: "GenderId",
                principalTable: "Genders",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Attendees_JobRoles_JobRoleId",
                table: "Attendees",
                column: "JobRoleId",
                principalTable: "JobRoles",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Attendees_ReferralSources_ReferralSourceId",
                table: "Attendees",
                column: "ReferralSourceId",
                principalTable: "ReferralSources",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
