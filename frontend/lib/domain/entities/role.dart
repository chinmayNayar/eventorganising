import 'package:equatable/equatable.dart';

enum RoleType { user, provider, vendor, hotel, expertMentor, manager, admin, nodalOfficer, support }

class RoleEntity extends Equatable {
  const RoleEntity({required this.type});

  final RoleType type;

  @override
  List<Object?> get props => [type];

  String get name => switch (type) {
        RoleType.user => 'USER',
        RoleType.provider => 'PROVIDER',
        RoleType.vendor => 'VENDOR',
        RoleType.hotel => 'HOTEL',
        RoleType.expertMentor => 'EXPERT_MENTOR',
        RoleType.manager => 'MANAGER',
        RoleType.admin => 'ADMIN',
        RoleType.nodalOfficer => 'NODAL_OFFICER',
        RoleType.support => 'SUPPORT',
      };

  factory RoleEntity.fromName(String role) {
    return RoleEntity(
      type: switch (role.toUpperCase()) {
        'PROVIDER' => RoleType.provider,
        'VENDOR' => RoleType.vendor,
        'HOTEL' => RoleType.hotel,
        'EXPERT_MENTOR' => RoleType.expertMentor,
        'MANAGER' => RoleType.manager,
        'ADMIN' => RoleType.admin,
        'NODAL_OFFICER' => RoleType.nodalOfficer,
        'SUPPORT' => RoleType.support,
        _ => RoleType.user,
      },
    );
  }
}
